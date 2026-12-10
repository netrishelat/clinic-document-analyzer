import {
  createChatResponse,
  deleteConversation,
  getConversation,
} from "../services/aiChatService.js";

export const chat = async (req, res, next) => {
  const question = String(req.body.question || "").trim();
  if (!question && !req.file) {
    return res.status(400).json({
      error: "A question or an image is required",
    });
  }
  try {
    const result = await createChatResponse({
      doctorId: req.userId,
      question,
      patientId: req.body.patientId ? String(req.body.patientId) : null,
      conversationId: req.body.conversationId
        ? String(req.body.conversationId)
        : null,
      file: req.file,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const conversation = await getConversation(
      req.userId,
      req.params.conversationId
    );
    res.status(200).json(conversation);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await deleteConversation(req.userId, req.params.conversationId);
    res.status(200).json({ message: "Conversation deleted" });
  } catch (error) {
    next(error);
  }
};
