import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { connectToDatabase } from "../lib/db.js";

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age;
};

export const registerDoctor = async (values) => {
  const db = await connectToDatabase();
  const [existing] = await db.execute(
    "SELECT id FROM doctors WHERE email = ?",
    [values.email]
  );
  if (existing.length > 0) {
    const error = new Error("Doctor already exists");
    error.status = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(values.password, 10);
  await db.execute(
    `INSERT INTO doctors
      (fullName, email, password, firstName, lastName, createdDate,
       phoneNumber, gender, dateOfBirth, address1, address2, city, state, pincode, age)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `${values.firstName} ${values.lastName}`,
      values.email,
      passwordHash,
      values.firstName,
      values.lastName,
      new Date(),
      values.phoneNumber,
      values.gender,
      values.dateOfBirth,
      values.address1,
      values.address2,
      values.city,
      values.state,
      values.pincode,
      calculateAge(values.dateOfBirth),
    ]
  );
};

export const loginDoctor = async ({ identifier, password }) => {
  const db = await connectToDatabase();
  const [rows] = await db.execute(
    `SELECT id, password
     FROM doctors
     WHERE email = ? OR phoneNumber = ? OR fullName = ?`,
    [identifier, identifier, identifier]
  );
  if (rows.length === 0) {
    const error = new Error("Doctor does not exist");
    error.status = 404;
    throw error;
  }

  const passwordMatches = await bcrypt.compare(password, rows[0].password);
  if (!passwordMatches) {
    const error = new Error("Wrong password");
    error.status = 401;
    throw error;
  }

  return jwt.sign(
    { id: rows[0].id },
    process.env.JWT_KEY,
    { expiresIn: "3h" }
  );
};

export const getDoctorById = async (doctorId) => {
  const db = await connectToDatabase();
  const [rows] = await db.execute(
    "SELECT * FROM doctors WHERE id = ?",
    [doctorId]
  );
  if (rows.length === 0) {
    const error = new Error("Doctor does not exist");
    error.status = 404;
    throw error;
  }
  return rows[0];
};
