import path from "path";
import { connectToDatabase } from "../lib/db.js";

const fileCategory = (file) => {
  const extension = path.extname(file.originalname).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"].includes(extension)) {
    return "image";
  }
  if ([".pdf", ".doc", ".docx", ".txt", ".xls", ".xlsx", ".ppt", ".pptx"].includes(extension)) {
    return "document";
  }
  if ([".mp4", ".avi", ".mov", ".wmv", ".mkv"].includes(extension)) {
    return "video";
  }
  if ([".mp3", ".wav", ".aac", ".flac"].includes(extension)) {
    return "audio";
  }
  return "other";
};

export const createConsultation = async ({ userId, body, files = [] }) => {
  const db = await connectToDatabase();
  const uploadIds = [];

  for (const file of files) {
    const [result] = await db.execute(
      `INSERT INTO uploads
       (userId, fileType, fileName, data, category, uploadDate)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        file.mimetype,
        file.originalname,
        file.buffer,
        fileCategory(file),
        new Date(),
      ]
    );
    uploadIds.push(result.insertId);
  }

  await db.execute(
    `INSERT INTO consultations
     (userId, uploadsID, doctorId, comorbidities, parts, problemDetails,
      status, doctorNote, createDate)
     VALUES (?, ?, NULL, ?, ?, ?, 'Open', NULL, ?)`,
    [
      userId,
      uploadIds.length ? uploadIds.join(",") : null,
      body.comorbidities || null,
      body.selectedBodyParts || null,
      body.problemDetails || null,
      new Date(),
    ]
  );
};

export const listConsultations = async ({ page, limit, searchTerm, filterField, filterValue }) => {
  const db = await connectToDatabase();
  const offset = (page - 1) * limit;
  const conditions = ["tc.status != 'Closed'"];
  const parameters = [];

  if (searchTerm) {
    conditions.push(`(u.username LIKE ? OR u.email LIKE ? OR u.mobileNumber LIKE ? OR tc.id LIKE ?)`);
    const term = `%${searchTerm}%`;
    parameters.push(term, term, term, term);
  }
  if (filterField === "status" && filterValue) {
    conditions.push("tc.status = ?");
    parameters.push(filterValue);
  }

  const whereClause = conditions.join(" AND ");
  const [rows] = await db.execute(
    `SELECT tc.id, tc.userId, u.username, u.dateOfBirth, u.mobileNumber,
            u.email, u.age, tc.uploadsID, tc.comorbidities, tc.parts,
            tc.problemDetails, tc.status, tc.doctorNote, tc.createDate,
            tc.updatedDate,
            GROUP_CONCAT(up.id) AS uploadIds,
            GROUP_CONCAT(up.fileName) AS uploadFileNames,
            GROUP_CONCAT(up.fileType) AS uploadFileTypes,
            GROUP_CONCAT(up.category) AS uploadCategories,
            GROUP_CONCAT(up.uploadDate) AS uploadDates
     FROM consultations tc
     LEFT JOIN users u ON tc.userId = u.id
     LEFT JOIN uploads up ON FIND_IN_SET(up.id, tc.uploadsID)
     WHERE ${whereClause}
     GROUP BY tc.id
     ORDER BY tc.createDate DESC
     LIMIT ? OFFSET ?`,
    [...parameters, limit, offset]
  );

  const [[count]] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM consultations tc
     LEFT JOIN users u ON tc.userId = u.id
     WHERE ${whereClause}`,
    parameters
  );

  return {
    data: rows.map((row) => ({
      consultationId: row.id,
      userId: row.userId,
      userName: row.username,
      age: row.age,
      mobileNumber: row.mobileNumber,
      dateOfBirth: row.dateOfBirth,
      userEmail: row.email,
      comorbidities: row.comorbidities,
      parts: row.parts,
      problemDetails: row.problemDetails,
      status: row.status,
      doctorNote: row.doctorNote,
      createDate: row.createDate,
      updatedDate: row.updatedDate,
      uploads: splitUploadNames(row),
    })),
    meta: {
      total: count.total,
      page,
      limit,
      totalPages: Math.ceil(count.total / limit),
    },
  };
};

const splitUploadNames = (row) => {
  const ids = row.uploadIds ? String(row.uploadIds).split(",") : [];
  const names = row.uploadFileNames ? String(row.uploadFileNames).split(",") : [];
  const types = row.uploadFileTypes ? String(row.uploadFileTypes).split(",") : [];
  const categories = row.uploadCategories ? String(row.uploadCategories).split(",") : [];
  const dates = row.uploadDates ? String(row.uploadDates).split(",") : [];
  return ids.map((id, index) => ({
    id: Number(id),
    fileName: names[index],
    fileType: types[index],
    category: categories[index],
    uploadDate: dates[index] ? new Date(dates[index]) : null,
  }));
};

export const getConsultation = async (id) => {
  const db = await connectToDatabase();
  const [rows] = await db.execute(
    `SELECT tc.*, u.username, u.email, u.age, u.dateOfBirth,
            u.mobileNumber, u.gender
     FROM consultations tc
     LEFT JOIN users u ON tc.userId = u.id
     WHERE tc.id = ?`,
    [id]
  );
  if (!rows.length) {
    const error = new Error("Consultation not found");
    error.status = 404;
    throw error;
  }

  const row = rows[0];
  const uploads = [];
  if (row.uploadsID) {
    const ids = row.uploadsID.split(",");
    const [uploadRows] = await db.query(
      "SELECT id, fileName, fileType, category, uploadDate, data FROM uploads WHERE id IN (?)",
      [ids]
    );
    for (const upload of uploadRows) {
      uploads.push({
        id: upload.id,
        fileName: upload.fileName,
        fileType: upload.fileType,
        category: upload.category,
        uploadDate: upload.uploadDate,
        uploadData: upload.data
          ? `data:${upload.fileType};base64,${Buffer.from(upload.data).toString("base64")}`
          : null,
      });
    }
  }

  return {
    consultationId: row.id,
    userId: row.userId,
    userName: row.username,
    age: row.age,
    userEmail: row.email,
    dateOfBirth: row.dateOfBirth,
    mobileNumber: row.mobileNumber,
    gender: row.gender,
    comorbidities: row.comorbidities,
    parts: row.parts,
    problemDetails: row.problemDetails,
    status: row.status,
    doctorNote: row.doctorNote,
    createDate: row.createDate,
    updatedDate: row.updatedDate,
    uploads,
  };
};

export const updateConsultation = async (id, doctorNote) => {
  const db = await connectToDatabase();
  const [result] = await db.execute(
    `UPDATE consultations
     SET status = 'inProgress', doctorNote = ?, updatedDate = ?
     WHERE id = ?`,
    [doctorNote || null, new Date(), id]
  );
  if (result.affectedRows === 0) {
    const error = new Error("Consultation not found");
    error.status = 404;
    throw error;
  }
};

export const uploadConsultationFile = async (id, doctorId, file) => {
  const db = await connectToDatabase();
  const [consultations] = await db.execute(
    "SELECT id, uploadsID FROM consultations WHERE id = ?",
    [id]
  );
  if (!consultations.length) {
    const error = new Error("Consultation not found");
    error.status = 404;
    throw error;
  }

  const [result] = await db.execute(
    `INSERT INTO uploads
     (userId, fileType, fileName, data, category, uploadDate)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      doctorId,
      file.mimetype,
      file.originalname,
      file.buffer,
      fileCategory(file),
      new Date(),
    ]
  );
  const existingIds = consultations[0].uploadsID
    ? consultations[0].uploadsID.split(",").filter(Boolean)
    : [];
  await db.execute(
    "UPDATE consultations SET uploadsID = ?, updatedDate = ? WHERE id = ?",
    [[...existingIds, String(result.insertId)].join(","), new Date(), id]
  );

  return {
    id: result.insertId,
    fileName: file.originalname,
    fileType: file.mimetype,
    category: fileCategory(file),
    uploadDate: new Date(),
    uploadData: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
  };
};

export const deleteConsultation = async (id) => {
  const db = await connectToDatabase();
  const [result] = await db.execute(
    "DELETE FROM consultations WHERE id = ?",
    [id]
  );
  if (result.affectedRows === 0) {
    const error = new Error("Consultation not found");
    error.status = 404;
    throw error;
  }
};
