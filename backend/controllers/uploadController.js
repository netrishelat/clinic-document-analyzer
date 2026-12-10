import {
  addUploads,
  deleteUpload,
  getUploads,
} from "../services/uploadService.js";

export const uploadFiles = async (req, res, next) => {
  if (!req.files?.length) {
    return res.status(400).json({ message: "No files uploaded" });
  }
  try {
    await addUploads(req.userId, req.files);
    res.status(200).json({ message: "Files uploaded successfully" });
  } catch (error) {
    next(error);
  }
};

export const listFiles = async (req, res, next) => {
  try {
    const files = await getUploads(req.userId);
    res.status(200).json({ files });
  } catch (error) {
    next(error);
  }
};

export const removeFile = async (req, res, next) => {
  try {
    await deleteUpload(req.userId, req.params.photoId);
    res.status(200).json({
      message: "File deleted successfully",
      id: Number(req.params.photoId),
    });
  } catch (error) {
    next(error);
  }
};
