-- PTMS Database Schema (UTF-8 Compatible)
-- Run this in pgAdmin Query Tool or psql

-- Drop existing objects
DROP TABLE IF EXISTS patient_video CASCADE;
DROP TABLE IF EXISTS plan_item CASCADE;
DROP TABLE IF EXISTS planing CASCADE;
DROP TABLE IF EXISTS pt_video CASCADE;
DROP TABLE IF EXISTS staff CASCADE;
DROP TABLE IF EXISTS pt CASCADE;
DROP TABLE IF EXISTS patient CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS body_part_type CASCADE;
DROP TYPE IF EXISTS gender_type CASCADE;
DROP TYPE IF EXISTS role_type CASCADE;

-- Create ENUM types
CREATE TYPE role_type AS ENUM('Admin', 'Patient', 'PT', 'Team PT');
CREATE TYPE gender_type AS ENUM('Male', 'Female', 'Other');
CREATE TYPE body_part_type AS ENUM('Neck', 'Trunk', 'Shoulder', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle');

-- Users table
CREATE TABLE users(
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_role role_type NOT NULL,
    email VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patient table
CREATE TABLE patient(
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    gender gender_type,
    id_card_image_url VARCHAR(255),
    phone_number VARCHAR(20),
    caregiver_name VARCHAR(100),
    caregiver_contact VARCHAR(20)
);

-- PT table
CREATE TABLE pt(
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20)
);

-- Staff table
CREATE TABLE staff(
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20)
);

-- PT Video table
CREATE TABLE pt_video(
    id SERIAL PRIMARY KEY,
    pt_id INTEGER REFERENCES pt(id),
    title VARCHAR(100) NOT NULL,
    video_url VARCHAR(255) NOT NULL,
    body_part body_part_type NOT NULL,
    target_angle JSONB,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Treatment Plan table
CREATE TABLE planing(
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES patient(id) ON DELETE CASCADE,
    pt_id INTEGER REFERENCES pt(id),
    plan_name VARCHAR(100),
    objective TEXT,
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

-- Plan Items table
CREATE TABLE plan_item(
    id SERIAL PRIMARY KEY,
    planing_id INTEGER REFERENCES planing(id) ON DELETE CASCADE,
    pt_video_id INTEGER REFERENCES pt_video(id),
    body_part body_part_type NOT NULL,
    reps INTEGER DEFAULT 10,
    sets INTEGER DEFAULT 3,
    schedule VARCHAR(50)
);

-- Patient Video table
CREATE TABLE patient_video(
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES patient(id) ON DELETE CASCADE,
    pt_id INTEGER REFERENCES pt(id),
    planing_id INTEGER REFERENCES planing(id),
    plan_item_id INTEGER REFERENCES plan_item(id),
    video_url VARCHAR(255) NOT NULL,
    body_part body_part_type NOT NULL,
    pain_score INTEGER CHECK (pain_score BETWEEN 0 AND 10),
    ai_score DECIMAL,
    angle_landmark JSONB,
    analyzed_at TIMESTAMP,
    pt_score INTEGER,
    pt_review TEXT,
    reviewed_at TIMESTAMP,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO users (username, password_hash, user_role, email) VALUES
('admin', '$2b$10$dummyhash123', 'Admin', NULL),
('dr_somchai', '$2b$10$dummyhash456', 'PT', 'somchai@clinic.com'),
('asst_jane', '$2b$10$dummyhash789', 'Team PT', NULL),
('patient_bob', '$2b$10$dummyhash001', 'Patient', 'bob@clinic.com');

INSERT INTO pt (user_id, full_name, phone_number) VALUES
(2, 'Dr. Somchai', '081-111-2222');

INSERT INTO staff (user_id, full_name, phone_number) VALUES
(1, 'Admin System', '02-123-4567'),
(3, 'Nurse Jane', '089-999-8888');

INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact) VALUES
(4, 'Mr. Bob Smith', '1955-05-20', 'Male', '081-555-0000', 'Alice Smith', '081-555-9999');
