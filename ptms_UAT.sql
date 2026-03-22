-- ============================================================
-- PTMS UAT Database - Complete Data for POC Demonstration
-- ============================================================
-- All passwords are: 1234
-- Run this in pgAdmin Query Tool or via psql command
-- ============================================================

-- Drop existing data (in correct order to avoid FK violations)
DELETE FROM patient_video;
DELETE FROM plan_item;
DELETE FROM planing;
DELETE FROM pt_video;
DELETE FROM staff;
DELETE FROM pt;
DELETE FROM patient;
DELETE FROM users; -- Note: the table name is users (plural users usually, but let's check your schema)

-- Reset sequences to keep IDs clean for demo (Optional but helpful)
-- ALTER SEQUENCE user_id_seq RESTART WITH 1;
-- ALTER SEQUENCE patient_id_seq RESTART WITH 1;
-- ALTER SEQUENCE pt_id_seq RESTART WITH 1;

-- ============================================================
-- 1. USERS (All with password: 1234)
-- ============================================================
INSERT INTO users (username, password_hash, user_role, email) VALUES
('admin', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Admin', 'admin@ptms.com'),
('pt_somchai', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'PT', 'somchai@ptms.com'),
('pt_wilai', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'PT', 'wilai@ptms.com'),
('staff_jane', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Team PT', 'jane@ptms.com'),
('patient_bob', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Patient', 'bob@email.com'),
('patient_alice', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Patient', 'alice@email.com'),
('patient_john', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Patient', 'john@email.com'),
('patient_sara', '$2b$10$VY8kb/jqqq83r4Zpw0U.6OAqENkelybB27ws/L7DAcfd.JWAnaHaS', 'Patient', 'sara@email.com');

-- ============================================================
-- 2. PROFILES (Using subqueries to find correct user_id)
-- ============================================================

-- PT Profiles
INSERT INTO pt (user_id, full_name, phone_number) 
SELECT id, 'Dr. Somchai Jai-dee', '081-111-2222' FROM users WHERE username = 'pt_somchai';
INSERT INTO pt (user_id, full_name, phone_number) 
SELECT id, 'Dr. Wilai Ruk-dee', '082-222-3333' FROM users WHERE username = 'pt_wilai';

-- Staff Profile
INSERT INTO staff (user_id, full_name, phone_number) 
SELECT id, 'Nurse Jane', '083-333-4444' FROM users WHERE username = 'staff_jane';

-- Patient Profiles
INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact)
SELECT id, 'Mr. Bob Smith', '1955-05-20', 'Male', '081-555-0001', 'Alice Smith', '081-555-0002' FROM users WHERE username = 'patient_bob';
INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact)
SELECT id, 'Ms. Alice Johnson', '1960-08-15', 'Female', '082-555-0003', 'Robert Johnson', '082-555-0004' FROM users WHERE username = 'patient_alice';
INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact)
SELECT id, 'Mr. John Williams', '1958-03-10', 'Male', '083-555-0005', 'Mary Williams', '083-555-0006' FROM users WHERE username = 'patient_john';
INSERT INTO patient (user_id, full_name, birth_date, gender, phone_number, caregiver_name, caregiver_contact)
SELECT id, 'Ms. Sara Davis', '1965-12-25', 'Female', '084-555-0007', 'Tom Davis', '084-555-0008' FROM users WHERE username = 'patient_sara';

-- ============================================================
-- 3. PT VIDEO LIBRARY (Reference videos for exercises)
-- ============================================================
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Elbow Flexion - Basic', '/videos/pushup.mp4', 'Elbow', '{"min_angle": 120, "max_angle": 140}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Elbow Extension', '/videos/pushup.mp4', 'Elbow', '{"min_angle": 0, "max_angle": 10}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Knee Flexion - Sitting', '/videos/squat.mp4', 'Knee', '{"min_angle": 90, "max_angle": 120}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Knee Extension - Standing', '/videos/squat.mp4', 'Knee', '{"min_angle": 0, "max_angle": 15}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Shoulder Abduction', '/videos/pushup.mp4', 'Shoulder', '{"min_angle": 45, "max_angle": 90}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Shoulder Flexion', '/videos/pushup.mp4', 'Shoulder', '{"min_angle": 90, "max_angle": 120}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_somchai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Hip Abduction - Standing', '/videos/hip_abduction.mp4', 'Hip', '{"min_angle": 30, "max_angle": 45}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_wilai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Hip Extension', '/videos/hip_extension.mp4', 'Hip', '{"min_angle": 10, "max_angle": 30}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_wilai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Trunk Rotation - Seated', '/videos/trunk_rotation.mp4', 'Trunk', '{"min_angle": 30, "max_angle": 45}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_wilai';
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle)
SELECT p.id, 'Neck Flexion', '/videos/neck_flexion.mp4', 'Neck', '{"min_angle": 30, "max_angle": 45}' FROM pt p JOIN users u ON p.user_id = u.id WHERE u.username = 'pt_wilai';

-- ============================================================
-- 4. TREATMENT PLANS (Planing)
-- ============================================================
INSERT INTO planing (patient_id, pt_id, plan_name, objective, start_date, end_date, status)
SELECT pa.id, pt.id, 'Stroke Recovery Plan', 'Improve arm ROM', '2025-01-01', '2025-02-01', 'ACTIVE'
FROM patient pa JOIN users u_pa ON pa.user_id = u_pa.id
JOIN pt pt ON pt.user_id = (SELECT id FROM users WHERE username = 'pt_somchai')
WHERE u_pa.username = 'patient_bob';

INSERT INTO planing (patient_id, pt_id, plan_name, objective, start_date, end_date, status)
SELECT pa.id, pt.id, 'Knee Rehab Plan', 'Restore mobility', '2025-01-05', '2025-02-15', 'ACTIVE'
FROM patient pa JOIN users u_pa ON pa.user_id = u_pa.id
JOIN pt pt ON pt.user_id = (SELECT id FROM users WHERE username = 'pt_somchai')
WHERE u_pa.username = 'patient_alice';

-- ============================================================
-- 5. PLAN ITEMS
-- ============================================================
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets, schedule)
SELECT pl.id, pv.id, 'Elbow', 10, 3, 'Daily'
FROM planing pl JOIN patient pa ON pl.patient_id = pa.id JOIN users u ON pa.user_id = u.id
JOIN pt_video pv ON pv.title = 'Elbow Flexion - Basic'
WHERE u.username = 'patient_bob';

INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets, schedule)
SELECT pl.id, pv.id, 'Knee', 15, 2, 'Daily'
FROM planing pl JOIN patient pa ON pl.patient_id = pa.id JOIN users u ON pa.user_id = u.id
JOIN pt_video pv ON pv.title = 'Knee Flexion - Sitting'
WHERE u.username = 'patient_alice';

-- ============================================================
-- 6. PATIENT VIDEOS (Simulation)
-- ============================================================
INSERT INTO patient_video (
    patient_id, pt_id, planing_id, plan_item_id,
    video_url, body_part, pain_score, ai_score, angle_landmark, upload_date
)
SELECT pa.id, pt.id, pl.id, pi.id, '/videos/pushup.mp4', 'Elbow', 2, 85, '{}', NOW()
FROM patient pa JOIN users u ON pa.user_id = u.id
JOIN pt pt ON pt.user_id = (SELECT id FROM users WHERE username = 'pt_somchai')
JOIN planing pl ON pl.patient_id = pa.id
JOIN plan_item pi ON pi.planing_id = pl.id
WHERE u.username = 'patient_bob' AND pi.body_part = 'Elbow' LIMIT 1;

INSERT INTO patient_video (
    patient_id, pt_id, planing_id, plan_item_id,
    video_url, body_part, pain_score, ai_score, angle_landmark, upload_date
)
SELECT pa.id, pt.id, pl.id, pi.id, '/videos/squat.mp4', 'Knee', 3, 80, '{}', NOW()
FROM patient pa JOIN users u ON pa.user_id = u.id
JOIN pt pt ON pt.user_id = (SELECT id FROM users WHERE username = 'pt_somchai')
JOIN planing pl ON pl.patient_id = pa.id
JOIN plan_item pi ON pi.planing_id = pl.id
WHERE u.username = 'patient_alice' AND pi.body_part = 'Knee' LIMIT 1;
