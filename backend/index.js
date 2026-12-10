import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRouter from "./routes/authRoutes.js";
import uploadRouter from "./routes/upload.js";
import forgotPassRouter from "./routes/forgotPass.js";
import aiChatRouter from "./routes/aiChat.js";
import consultationRouter from "./routes/consultations.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "2mb" }));

app.use("/auth", authRouter);
app.use("/auth", forgotPassRouter);
app.use("/upload", uploadRouter);
app.use("/ask-ai", aiChatRouter);
app.use("/consultations", consultationRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "Clinic Document Analyzer" });
});

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({
    message:
      status >= 500
        ? "Internal server error"
        : err.message || "Request failed",
  });
});

app.listen(port, () => {
  console.log(`Clinic Document Analyzer API listening on http://localhost:${port}`);
});