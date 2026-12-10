CREATE DATABASE IF NOT EXISTS clinic_doc_analyzer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clinic_doc_analyzer;

CREATE TABLE IF NOT EXISTS doctors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(120) NOT NULL,
  firstName VARCHAR(60) NOT NULL,
  lastName VARCHAR(60) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phoneNumber VARCHAR(30),
  password VARCHAR(255) NOT NULL,
  gender VARCHAR(20),
  dateOfBirth DATE,
  age INT,
  address1 VARCHAR(255),
  address2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(20),
  createdDate DATETIME,
  updatedDate DATETIME
);

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(120),
  email VARCHAR(190),
  mobileNumber VARCHAR(30),
  dateOfBirth DATE,
  age INT,
  gender VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS uploads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  userId INT UNSIGNED NOT NULL,
  fileType VARCHAR(120),
  fileName VARCHAR(255) NOT NULL,
  data LONGBLOB NOT NULL,
  category VARCHAR(30),
  uploadDate DATETIME,
  INDEX idx_upload_user (userId)
);

CREATE TABLE IF NOT EXISTS consultations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  userId INT UNSIGNED NOT NULL,
  uploadsID TEXT,
  doctorId INT UNSIGNED,
  comorbidities TEXT,
  parts TEXT,
  problemDetails TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Open',
  doctorNote TEXT,
  createDate DATETIME,
  updatedDate DATETIME,
  INDEX idx_consultation_status (status),
  INDEX idx_consultation_user (userId)
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id VARCHAR(36) PRIMARY KEY,
  doctorId INT UNSIGNED NOT NULL,
  patientId VARCHAR(36),
  messages JSON NOT NULL,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL,
  INDEX idx_ai_conversation_doctor (doctorId),
  INDEX idx_ai_conversation_patient (patientId)
);
