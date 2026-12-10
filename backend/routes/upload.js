import express from "express";
import multer from "multer";
import verifyToken from "../middleware/auth.js";
import {
  listFiles,
  removeFile,
  uploadFiles,
} from "../controllers/uploadController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
});

router.post("/", verifyToken, upload.array("photos", 10), uploadFiles);
router.get("/", verifyToken, listFiles);
router.delete("/:photoId", verifyToken, removeFile);

export default router;
