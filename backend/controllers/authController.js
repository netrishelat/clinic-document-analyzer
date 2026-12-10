import {
  getDoctorById,
  loginDoctor,
  registerDoctor,
} from "../services/authService.js";

export const register = async (req, res, next) => {
  const {
    firstName,
    lastName,
    email,
    password,
  } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({
      message: "First name, last name, email, and password are required",
    });
  }
  if (password.length < 8) {
    return res.status(400).json({
      message: "Password must be at least 8 characters",
    });
  }

  try {
    await registerDoctor(req.body);
    res.status(201).json({ message: "Doctor created successfully" });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({
      message: "Identifier and password are required",
    });
  }

  try {
    const token = await loginDoctor({ identifier, password });
    res.status(201).json({ token });
  } catch (error) {
    next(error);
  }
};

export const home = async (req, res, next) => {
  try {
    const user = await getDoctorById(req.userId);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
