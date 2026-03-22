-- Update user passwords
-- All passwords are: password123
-- Hash generated with bcrypt

UPDATE users SET password_hash = '$2b$10$6v.s1Ik52WN77rTfrjzneuwj7r28Ob8KdNo/1C0.SSO1DdhVH28/q' WHERE username = 'admin';
UPDATE users SET password_hash = '$2b$10$6v.s1Ik52WN77rTfrjzneuwj7r28Ob8KdNo/1C0.SSO1DdhVH28/q' WHERE username = 'dr_somchai';
UPDATE users SET password_hash = '$2b$10$6v.s1Ik52WN77rTfrjzneuwj7r28Ob8KdNo/1C0.SSO1DdhVH28/q' WHERE username = 'asst_jane';
UPDATE users SET password_hash = '$2b$10$6v.s1Ik52WN77rTfrjzneuwj7r28Ob8KdNo/1C0.SSO1DdhVH28/q' WHERE username = 'patient_bob';
