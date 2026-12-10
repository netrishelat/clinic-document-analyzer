import {
  createConsultation,
  deleteConsultation,
  getConsultation,
  listConsultations,
  updateConsultation,
  uploadConsultationFile,
} from "../services/consultationService.js";

export const create = async (req, res, next) => {
  try {
    await createConsultation({
      userId: req.userId,
      body: req.body,
      files: req.files,
    });
    res.status(201).json({ message: "Consultation data saved successfully" });
  } catch (error) {
    next(error);
  }
};

export const list = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    if (page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({ message: "Invalid pagination parameters" });
    }
    const result = await listConsultations({
      page,
      limit,
      searchTerm: req.query.searchTerm,
      filterField: req.query.filterField,
      filterValue: req.query.filterValue,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    res.status(200).json(await getConsultation(req.params.id));
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    await updateConsultation(req.params.id, req.body.doctorNote);
    res.status(200).json({ message: "Consultation record updated successfully" });
  } catch (error) {
    next(error);
  }
};

export const uploadFile = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ message: "A file is required" });
  }
  try {
    const upload = await uploadConsultationFile(
      req.params.id,
      req.userId,
      req.file
    );
    res.status(201).json(upload);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await deleteConsultation(req.params.id);
    res.status(200).json({ message: "Consultation deleted successfully" });
  } catch (error) {
    next(error);
  }
};
