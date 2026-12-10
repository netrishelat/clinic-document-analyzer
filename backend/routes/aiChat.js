import express from "express";
import multer from "multer";
import verifyToken from "../middleware/auth.js";
import {
  chat,
  getById,
  remove,
} from "../controllers/aiChatController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

router.post("/", verifyToken, upload.single("file"), chat);
router.get("/conversations/:conversationId", verifyToken, getById);
router.delete("/conversations/:conversationId", verifyToken, remove);

export default router;
