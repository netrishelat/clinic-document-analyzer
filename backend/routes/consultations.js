import express from "express";
import multer from "multer";
import verifyToken from "../middleware/auth.js";
import {
  create,
  getById,
  list,
  remove,
  update,
  uploadFile,
} from "../controllers/consultationController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
});

router.post("/", verifyToken, upload.array("files", 10), create);
router.get("/", verifyToken, list);
router.get("/:id", verifyToken, getById);
router.put("/:id", verifyToken, update);
router.post("/:id/upload", verifyToken, upload.single("file"), uploadFile);
router.delete("/:id", verifyToken, remove);

export default router;
