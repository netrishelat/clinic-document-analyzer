import path from "path";
import { connectToDatabase } from "../lib/db.js";

const getCategory = (file) => {
  const extension = path.extname(file.originalname).toLowerCase();
  return [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"].includes(extension)
    ? "image"
    : "document";
};

export const addUploads = async (doctorId, files) => {
  const db = await connectToDatabase();
  for (const file of files) {
    await db.execute(
      `INSERT INTO uploads
       (userId, fileType, fileName, data, category, uploadDate)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        doctorId,
        file.mimetype,
        file.originalname,
        file.buffer,
        getCategory(file),
        new Date(),
      ]
    );
  }
};

export const getUploads = async (doctorId) => {
  const db = await connectToDatabase();
  const [rows] = await db.execute(
    `SELECT id, fileName, data, fileType, category, uploadDate, userId
     FROM uploads
     WHERE userId = ?`,
    [doctorId]
  );
  return rows.map((file) => ({
    filename: file.fileName,
    type: file.fileType,
    data: `data:${file.fileType};base64,${Buffer.from(file.data).toString("base64")}`,
    date: file.uploadDate,
    category: file.category,
    userId: file.userId,
    id: file.id,
  }));
};

export const deleteUpload = async (doctorId, uploadId) => {
  const id = Number(uploadId);
  if (!Number.isInteger(id)) {
    const error = new Error("Invalid upload ID");
    error.status = 400;
    throw error;
  }
  const db = await connectToDatabase();
  const [result] = await db.execute(
    "DELETE FROM uploads WHERE id = ? AND userId = ?",
    [id, doctorId]
  );
  if (result.affectedRows === 0) {
    const error = new Error("Upload not found");
    error.status = 404;
    throw error;
  }
};
