import axios from "axios";
import crypto from "crypto";
import OpenAI from "openai";
import { connectToDatabase } from "../lib/db.js";

const DEFAULT_SYSTEM_PROMPT = `You are Clinic Document Analyzer's clinical document assistant.
Help licensed clinicians analyze uploaded documents and patient context.
Base conclusions only on supplied information. State uncertainty explicitly.
Never diagnose a patient, prescribe treatment, or replace clinician judgment.
Do not invent findings, values, citations, or patient data.
Respond clearly, separate observations from interpretations, and flag urgent findings for immediate clinician review.`;

const MAX_HISTORY_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 4000;

const parseHistory = (value) => {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const trimHistory = (messages) =>
  messages
    .filter((message) => ["user", "assistant"].includes(message.role))
    .map((message) => ({
      role: message.role,
      content: String(message.content || "").slice(0, MAX_MESSAGE_LENGTH),
    }))
    .slice(-MAX_HISTORY_MESSAGES);

const buildPatientContext = (patient) => [
  `Patient/consultation ID: ${patient.id}`,
  `Patient name: ${patient.username || "Not provided"}`,
  `Age: ${patient.age || "Not provided"}`,
  `Gender: ${patient.gender || "Not provided"}`,
  `Comorbidities: ${patient.comorbidities || "Not provided"}`,
  `Affected body parts: ${patient.parts || "Not provided"}`,
  `Reason for visit: ${patient.problemDetails || "Not provided"}`,
  `Consultation status: ${patient.status || "Not provided"}`,
  `Doctor note: ${patient.doctorNote || "Not provided"}`,
].join("\n");

const generateOpenAiResponse = async (messages, temperature, contextTokens) => {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("OPENAI_API_KEY is not configured");
    error.code = "OPENAI_NOT_CONFIGURED";
    error.status = 503;
    throw error;
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });
  const openAiMessages = messages.map((message) => {
    if (message.images?.length) {
      return {
        role: "user",
        content: [
          { type: "text", text: message.content },
          ...message.images.map((base64) => ({
            type: "image_url",
            image_url: {
              url: `data:${message.imageMimeType || "image/jpeg"};base64,${base64}`,
            },
          })),
        ],
      };
    }
    return { role: message.role, content: message.content };
  });

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: openAiMessages,
    temperature,
    max_tokens: contextTokens,
  });
  return completion.choices?.[0]?.message?.content || "";
};

const generateOllamaResponse = async (messages, temperature, contextTokens) => {
  try {
    const response = await axios.post(
      `${process.env.OLLAMA_URL || "http://localhost:11434"}/api/chat`,
      {
        model: process.env.OLLAMA_MODEL || "llava",
        stream: false,
        messages,
        options: { temperature, num_ctx: contextTokens },
      },
      { headers: { "Content-Type": "application/json" }, timeout: 120000 }
    );
    return response.data.message?.content || response.data.response || "";
  } catch (error) {
    error.status = error.code === "ECONNREFUSED" ? 503 : 502;
    throw error;
  }
};

export const createChatResponse = async ({
  doctorId,
  question,
  patientId,
  conversationId,
  file,
}) => {
  const db = await connectToDatabase();
  const id = conversationId || crypto.randomUUID();
  const [[conversation]] = await db.execute(
    `SELECT id, patientId, messages
     FROM ai_conversations
     WHERE id = ? AND doctorId = ?`,
    [id, doctorId]
  );

  if (conversation && patientId && conversation.patientId !== patientId) {
    const error = new Error("Conversation does not belong to this patient");
    error.status = 400;
    throw error;
  }
  const effectivePatientId =
    patientId || conversation?.patientId || null;
  let history = trimHistory(
    conversation ? parseHistory(conversation.messages) : []
  );

  let patientContext = "";
  if (effectivePatientId) {
    const [rows] = await db.execute(
      `SELECT tc.id, tc.comorbidities, tc.parts, tc.problemDetails,
              tc.status, tc.doctorNote,
              u.username, u.age, u.gender
       FROM consultations tc
       LEFT JOIN users u ON tc.userId = u.id
       WHERE tc.id = ?`,
      [effectivePatientId]
    );
    if (rows.length) patientContext = buildPatientContext(rows[0]);
  }

  const messages = [
    {
      role: "system",
      content: String(
        process.env.AI_SYSTEM_PROMPT || DEFAULT_SYSTEM_PROMPT
      ).slice(0, 8000),
    },
    ...(patientContext
      ? [{ role: "system", content: `Patient context:\n${patientContext}` }]
      : []),
    ...history,
  ];

  const currentMessage = {
    role: "user",
    content: question || "Please analyze the attached image.",
  };
  if (file) {
    currentMessage.images = [file.buffer.toString("base64")];
    currentMessage.imageMimeType = file.mimetype;
  }
  messages.push(currentMessage);

  const provider = String(process.env.AI_PROVIDER || "ollama").toLowerCase();
  if (!["ollama", "openai"].includes(provider)) {
    const error = new Error("Invalid AI_PROVIDER configuration");
    error.status = 500;
    throw error;
  }
  const temperature = Number(process.env.AI_TEMPERATURE) || 0.2;
  const contextTokens = Number(process.env.AI_CONTEXT_TOKENS) || 4096;
  const aiResponse = String(
    provider === "openai"
      ? await generateOpenAiResponse(messages, temperature, contextTokens)
      : await generateOllamaResponse(messages, temperature, contextTokens)
  ).trim();

  if (!aiResponse) {
    const error = new Error("The AI provider returned an empty response");
    error.status = 502;
    throw error;
  }

  const updatedHistory = trimHistory([
    ...history,
    { role: "user", content: currentMessage.content },
    { role: "assistant", content: aiResponse },
  ]);
  await db.execute(
    `INSERT INTO ai_conversations
     (id, doctorId, patientId, messages, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE
       patientId = VALUES(patientId),
       messages = VALUES(messages),
       updatedAt = NOW()`,
    [id, doctorId, effectivePatientId, JSON.stringify(updatedHistory)]
  );

  return {
    conversationId: id,
    aiResponse,
    context: {
      historyMessages: updatedHistory.length,
      patientContextIncluded: Boolean(patientContext),
    },
  };
};

export const getConversation = async (doctorId, conversationId) => {
  const db = await connectToDatabase();
  const [[conversation]] = await db.execute(
    `SELECT id, patientId, messages, updatedAt
     FROM ai_conversations
     WHERE id = ? AND doctorId = ?`,
    [conversationId, doctorId]
  );
  if (!conversation) {
    const error = new Error("Conversation not found");
    error.status = 404;
    throw error;
  }
  return {
    ...conversation,
    messages: parseHistory(conversation.messages),
  };
};

export const deleteConversation = async (doctorId, conversationId) => {
  const db = await connectToDatabase();
  const [result] = await db.execute(
    "DELETE FROM ai_conversations WHERE id = ? AND doctorId = ?",
    [conversationId, doctorId]
  );
  if (result.affectedRows === 0) {
    const error = new Error("Conversation not found");
    error.status = 404;
    throw error;
  }
};
