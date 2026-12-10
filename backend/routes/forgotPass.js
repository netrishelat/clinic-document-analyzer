import express from "express";
import {
  forgotPassword,
  resetPasswordFromToken,
} from "../controllers/passwordResetController.js";

const router = express.Router();

router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPasswordFromToken);

export default router;