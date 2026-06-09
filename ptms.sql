-- ============================================================
-- PTMS: Physical Therapy Management System Database
-- Consolidated Schema + Mock Data
-- Includes: line_user_id for LINE Messaging notifications
-- ============================================================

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

-- ------------------------------------------------------------
-- ENUM TYPES 
-- ------------------------------------------------------------
CREATE TYPE role_type as ENUM('Admin', 'Patient', 'PT', 'Team PT');
CREATE TYPE gender_type as ENUM('Male', 'Female', 'Other');
CREATE TYPE body_part_type as ENUM(
    'Neck',      -- คอ
    'Trunk',     -- ลำตัว (Balance)
    'Shoulder',  -- ไหล่
    'Elbow',     -- ศอก
    'Wrist',     -- ข้อมือ
    'Hip',       -- สะโพก
    'Knee',      -- เข่า
    'Ankle'      -- ข้อเท้า
);

-- ------------------------------------------------------------
--  USERS TABLE 
-- ------------------------------------------------------------
CREATE TABLE users(
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, 
    user_role role_type NOT NULL,
    email VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- ROLE TABLES
-- ------------------------------------------------------------
CREATE TABLE patient(
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    gender gender_type,
    id_card_image_url VARCHAR(255),
    phone_number VARCHAR(20),
    caregiver_name VARCHAR(100),
    caregiver_contact VARCHAR(20),
    line_user_id VARCHAR(50)
);

-- Unique partial index: one LINE account per patient
CREATE UNIQUE INDEX idx_patient_line_user_id
  ON patient (line_user_id) WHERE line_user_id IS NOT NULL;

CREATE TABLE pt(
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    line_user_id VARCHAR(50)
);

-- Unique partial index: one LINE account per PT
CREATE UNIQUE INDEX idx_pt_line_user_id
  ON pt (line_user_id) WHERE line_user_id IS NOT NULL;

CREATE TABLE staff( -- 'Admin' or 'Team PT' 
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20)
);

-- ------------------------------------------------------------
-- CLINIC DATA
-- ------------------------------------------------------------

-- Video reference from PT
CREATE TABLE pt_video(
    id SERIAL PRIMARY KEY,
    pt_id INTEGER REFERENCES pt(id),
    title VARCHAR(100) NOT NULL,
    video_url VARCHAR(255) NOT NULL, -- file path
    body_part body_part_type NOT NULL, -- ENUM
    target_angle JSONB, -- angle degree
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Treatment Plan (Master - เหมือนหัวใบเสร็จ)
CREATE TABLE planing(
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES patient(id) ON DELETE CASCADE,
    pt_id INTEGER REFERENCES pt(id),
    plan_name VARCHAR(100),
    objective TEXT, -- เป้าหมายการรักษา
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    status VARCHAR(20) DEFAULT 'ACTIVE' -- ACTIVE, COMPLETED
);

-- Plan Items (Detail - เหมือนรายการในใบเสร็จ)
CREATE TABLE plan_item(
    id SERIAL PRIMARY KEY,
    planing_id INTEGER REFERENCES planing(id) ON DELETE CASCADE,
    pt_video_id INTEGER REFERENCES pt_video(id), -- อ้างอิงคลิปตัวอย่าง
    body_part body_part_type NOT NULL,
    reps INTEGER DEFAULT 10,           -- จำนวนครั้ง
    sets INTEGER DEFAULT 3,            -- จำนวนเซ็ต
    schedule VARCHAR(50)               -- เช่น 'Mon-Wed-Fri', 'Everyday'
);

-- Patient Video 
CREATE TABLE patient_video(
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES patient(id) ON DELETE CASCADE,
    pt_id INTEGER REFERENCES pt(id), 
    planing_id INTEGER REFERENCES planing(id), -- reference planing (Optional)
    plan_item_id INTEGER REFERENCES plan_item(id),
    video_url VARCHAR(255) NOT NULL,
    body_part body_part_type NOT NULL,
    pain_score INTEGER CHECK (pain_score BETWEEN 0 AND 10),
    
    -- AI Analysis Result
    ai_score DECIMAL,
    angle_landmark JSONB, -- mediapipe เก็บพิกัด 33 จุด + องศาที่วัดได้
    analyzed_at TIMESTAMP,

    -- PT Review Result
    pt_score INTEGER,
    pt_review TEXT, 
    reviewed_at TIMESTAMP,

    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- MOCK DATA (Sample Data)
-- ============================================================

-- Insert USERS (password: Password123! for all)
INSERT INTO users (username, password_hash, user_role, email) VALUES
('admin', '$2b$10$Iwz/.rQzCSB14FezIOY7lO7obMZwfiqnJ.INpAiYdQ.gFdNnjC7MO', 'Admin', 'admin@ptms.local'),
('dr_somchai', '$2b$10$Iwz/.rQzCSB14FezIOY7lO7obMZwfiqnJ.INpAiYdQ.gFdNnjC7MO', 'PT', 'somchai@clinic.com'),
('asst_jane', '$2b$10$Iwz/.rQzCSB14FezIOY7lO7obMZwfiqnJ.INpAiYdQ.gFdNnjC7MO', 'Team PT', 'jane@ptms.local'),
('patient_bob', '$2b$10$Iwz/.rQzCSB14FezIOY7lO7obMZwfiqnJ.INpAiYdQ.gFdNnjC7MO', 'Patient', 'bob.smith@email.com');

-- Insert PROFILES
-- PT Profile
INSERT INTO pt (user_id, full_name, phone_number) VALUES
(2, 'Dr. Somchai Jai-dee' , '081-111-2222');

-- Staff/Team PT Profile
INSERT INTO staff (user_id, full_name, phone_number) VALUES
(1, 'Admin System', '02-123-4567'),
(3, 'Nurse Jane', '089-999-8888');

-- Patient Profile (Stroke Patient)
INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact) VALUES
(4, 'Mr. Bob Smith', '1955-05-20', 'Male', '081-555-0000', 'Alice Smith (Daughter)', '081-555-9999');

-- Insert CLINICAL DATA
-- PT Uploads Reference Videos
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle) VALUES
(1, 'Basic Elbow Flexion', 'http://cloud.com/vdo/elbow_flex.mp4', 'Elbow', '{"min_angle": 120, "hold_time_sec": 5}'),
(1, 'Knee Extension (Sitting)', 'http://cloud.com/vdo/knee_ext.mp4', 'Knee', '{"min_angle": 180, "hold_time_sec": 10}');

-- PT Creates Treatment Plan (Master)
INSERT INTO planing (patient_id, pt_id, plan_name, objective) VALUES
(1, 1, 'Stroke Recovery: Week 1-4', 'Improve Range of Motion (ROM) on right side');

-- Plan Items (Detail) - อ้างอิง pt_video_id
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets, schedule) VALUES
(1, 1, 'Elbow', 10, 3, 'Mon-Wed-Fri'),   -- ref: Basic Elbow Flexion
(1, 2, 'Knee',  15, 2, 'Everyday');       -- ref: Knee Extension (Sitting)

-- Insert OPERATIONAL DATA
-- Patient Uploads Video (Assignment)
INSERT INTO patient_video (
    patient_id, pt_id, planing_id, 
    video_url, body_part, pain_score, 
    ai_score, angle_landmark, analyzed_at,
    pt_score, pt_review, reviewed_at
) VALUES
-- 1. Video Processed by AI (Auto)
(1, 1, 1, 
 'http://cloud.com/uploads/bob_elbow_01.mp4', 'Elbow', 3,
 85, '{"max_angle": 110, "landmarks": [{"idx": 11, "x": 0.5, "y": 0.5}]}', NOW(),
 NULL, NULL, NULL),

-- 2. Video Reviewed by PT (Completed)
(1, 1, 1, 
 'http://cloud.com/uploads/bob_knee_01.mp4', 'Knee', 2,
 90, '{"max_angle": 175, "landmarks": [{"idx": 23, "x": 0.6, "y": 0.6}]}', NOW() - INTERVAL '1 day',
 95, 'Great extension! Keep keeping your back straight.', NOW());
