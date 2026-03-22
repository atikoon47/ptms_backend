-- ============================================================
-- PTMS: Reset Password Script
-- Fixes 401 Unauthorized errors by resetting all passwords
-- Run this if login fails with "Invalid credentials"
-- ============================================================

-- Update ALL users to use password: Password123!
-- Hash: $2b$10$RZU/EvdStycsvN6/nEp9/.4upo4dgkTf8Mqt38eKrnWEtCk7ZB7Ty

UPDATE users 
SET password_hash = '$2b$10$RZU/EvdStycsvN6/nEp9/.4upo4dgkTf8Mqt38eKrnWEtCk7ZB7Ty'
WHERE user_role IN ('Admin', 'PT', 'Team PT', 'Patient');

-- Verify the update
SELECT 
    id,
    username,
    user_role,
    email,
    CASE 
        WHEN password_hash LIKE '$2b$10$%' THEN '✓ Hash looks valid'
        ELSE '✗ Hash may be incorrect'
    END as hash_status
FROM users
ORDER BY id;

-- Count how many users were updated
SELECT 
    user_role,
    COUNT(*) as count
FROM users
GROUP BY user_role;

-- ============================================================
-- Expected Output:
-- ============================================================
-- id | username     | user_role | email                | hash_status
-- ---|--------------|-----------|----------------------|-------------------
-- 1  | admin        | Admin     | admin@ptms.com       | ✓ Hash looks valid
-- 2  | dr_somchai   | PT        | somchai@clinic.com   | ✓ Hash looks valid
-- 3  | nurse_jane   | Team PT   | jane@clinic.com      | ✓ Hash looks valid
-- 4  | patient_bob  | Patient   | bob.smith@email.com  | ✓ Hash looks valid
-- ============================================================
