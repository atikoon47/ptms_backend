-- ============================================================
-- PTMS: Default User Accounts Script
-- Run this AFTER ptms_final.sql to add working user accounts
-- ============================================================

-- First, clear existing mock data to avoid conflicts
DELETE FROM patient_video;
DELETE FROM plan_item;
DELETE FROM planing;
DELETE FROM pt_video;
DELETE FROM patient;
DELETE FROM pt;
DELETE FROM staff;
DELETE FROM users;

-- Reset sequences
ALTER SEQUENCE users_id_seq RESTART WITH 1;
ALTER SEQUENCE pt_id_seq RESTART WITH 1;
ALTER SEQUENCE patient_id_seq RESTART WITH 1;
ALTER SEQUENCE staff_id_seq RESTART WITH 1;
ALTER SEQUENCE pt_video_id_seq RESTART WITH 1;
ALTER SEQUENCE planing_id_seq RESTART WITH 1;
ALTER SEQUENCE plan_item_id_seq RESTART WITH 1;
ALTER SEQUENCE patient_video_id_seq RESTART WITH 1;

-- ============================================================
-- DEFAULT USER ACCOUNTS
-- All passwords are: Password123! (hashed with bcrypt)
-- Hash: $2b$10$jVIlLPJ5RL3C0ff1qmEyjuXVUlIBwoUWHH.aGIJV3.L316bwGW7Wy
-- ============================================================

-- 1. Admin Account
INSERT INTO users (username, password_hash, user_role, email, created_at) VALUES
('admin', '$2b$10$jVIlLPJ5RL3C0ff1qmEyjuXVUlIBwoUWHH.aGIJV3.L316bwGW7Wy', 'Admin', 'admin@ptms.com', NOW());

INSERT INTO staff (user_id, full_name, phone_number) VALUES
(1, 'System Administrator', '02-123-4567');

-- 2. Physical Therapist Account
INSERT INTO users (username, password_hash, user_role, email, created_at) VALUES
('dr_somchai', '$2b$10$jVIlLPJ5RL3C0ff1qmEyjuXVUlIBwoUWHH.aGIJV3.L316bwGW7Wy', 'PT', 'somchai@clinic.com', NOW());

INSERT INTO pt (user_id, full_name, phone_number) VALUES
(2, 'Dr. Somchai Jai-dee', '081-111-2222');

-- 3. Team PT / Nurse Account
INSERT INTO users (username, password_hash, user_role, email, created_at) VALUES
('nurse_jane', '$2b$10$jVIlLPJ5RL3C0ff1qmEyjuXVUlIBwoUWHH.aGIJV3.L316bwGW7Wy', 'Team PT', 'jane@clinic.com', NOW());

INSERT INTO staff (user_id, full_name, phone_number) VALUES
(3, 'Nurse Jane', '089-999-8888');

-- 4. Patient Account
INSERT INTO users (username, password_hash, user_role, email, created_at) VALUES
('patient_bob', '$2b$10$jVIlLPJ5RL3C0ff1qmEyjuXVUlIBwoUWHH.aGIJV3.L316bwGW7Wy', 'Patient', 'bob.smith@email.com', NOW());

INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact) VALUES
(4, 'Mr. Bob Smith', '1955-05-20', 'Male', '081-555-0000', 'Alice Smith (Daughter)', '081-555-9999');

-- ============================================================
-- SAMPLE CLINICAL DATA
-- ============================================================

-- PT Reference Videos
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date) VALUES
(1, 'Basic Elbow Flexion', 'http://cloud.com/vdo/elbow_flex.mp4', 'Elbow', '{"rom": 145}', NOW()),
(1, 'Knee Extension Sitting', 'http://cloud.com/vdo/knee_ext.mp4', 'Knee', '{"rom": 170}', NOW());

-- Treatment Plan
INSERT INTO planing (patient_id, pt_id, plan_name, objective, start_date, end_date, status) VALUES
(1, 1, 'Stroke Recovery: Week 1-4', 'Improve Range of Motion (ROM) on right side', 
 '2026-03-01', '2026-04-01', 'ACTIVE');

-- Plan Items
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets, schedule) VALUES
(1, 1, 'Elbow', 10, 3, 'Mon-Wed-Fri'),
(1, 2, 'Knee', 15, 2, 'Everyday');

-- Patient Videos (Sample data)
INSERT INTO patient_video (
    patient_id, pt_id, planing_id, plan_item_id,
    video_url, body_part, pain_score,
    ai_score, angle_landmark, analyzed_at,
    pt_score, pt_review, reviewed_at, upload_date
) VALUES
(1, 1, 1, 1,
 'http://cloud.com/uploads/bob_elbow_01.mp4', 'Elbow', 2,
 78.5, '{"body_part": "Elbow", "max_angle": 135, "min_angle": 20, "rom": 115, "total_frames_analyzed": 240}', 
 NOW(), NULL, NULL, NULL, NOW());

-- ============================================================
-- VERIFICATION QUERIES
-- Run these to verify data was inserted correctly
-- ============================================================

-- Check users
SELECT id, username, user_role, email FROM users;

-- Check profiles
SELECT u.username, u.user_role, 
       COALESCE(p.full_name, s.full_name, pt.full_name) as full_name
FROM users u
LEFT JOIN patient p ON u.id = p.user_id
LEFT JOIN staff s ON u.id = s.user_id
LEFT JOIN pt pt ON u.id = pt.user_id;

-- ============================================================
-- LOGIN CREDENTIALS SUMMARY
-- ============================================================
-- 
-- All accounts use password: Password123!
--
-- Username      | Role      | Email
-- --------------|-----------|---------------------------
-- admin         | Admin     | admin@ptms.com
-- dr_somchai    | PT        | somchai@clinic.com
-- nurse_jane    | Team PT   | jane@clinic.com
-- patient_bob   | Patient   | bob.smith@email.com
--
-- ============================================================
