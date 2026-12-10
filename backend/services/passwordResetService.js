import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { connectToDatabase } from "../lib/db.js";

const getTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

export const sendPasswordReset = async (email) => {
  if (!email) {
    const error = new Error("Email is required");
    error.status = 400;
    throw error;
  }

  const db = await connectToDatabase();
  const [rows] = await db.execute(
    "SELECT id FROM doctors WHERE email = ?",
    [email]
  );
  if (rows.length === 0) {
    const error = new Error("Email not found");
    error.status = 404;
    throw error;
  }

  const token = jwt.sign(
    { email },
    process.env.EMAIL_SECRET,
    { expiresIn: "1h" }
  );
  const resetLink =
    `${process.env.FRONTEND_URL || "http://localhost:5173"}` +
    `/reset-password/${token}`;

  await getTransporter().sendMail({
    to: email,
    subject: "Clinic Document Analyzer password reset",
    text: `Click the link to reset your password: ${resetLink}`,
  });
};

export const resetPassword = async ({ token, newPassword, confirmPassword }) => {
  if (!newPassword || !confirmPassword) {
    const error = new Error("Both passwords are required");
    error.status = 400;
    throw error;
  }
  if (newPassword !== confirmPassword) {
    const error = new Error("Passwords do not match");
    error.status = 400;
    throw error;
  }
  if (newPassword.length < 8) {
    const error = new Error("Password must be at least 8 characters");
    error.status = 400;
    throw error;
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.EMAIL_SECRET);
  } catch {
    const error = new Error("Invalid or expired reset token");
    error.status = 401;
    throw error;
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const db = await connectToDatabase();
  await db.execute(
    "UPDATE doctors SET password = ?, updatedDate = ? WHERE email = ?",
    [passwordHash, new Date(), decoded.email]
  );
};
