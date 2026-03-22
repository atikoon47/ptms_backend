-- ============================================================
-- FIX: NULL username values in users table
-- Run this to fix the "column username contains null values" error
-- ============================================================

-- Step 1: Update NULL usernames to temporary values
UPDATE users 
SET username = 'user_' || id 
WHERE username IS NULL;

-- Step 2: Verify the fix
SELECT id, username, email, user_role 
FROM users 
ORDER BY id;

-- Step 3: Count to confirm no NULLs remain
SELECT COUNT(*) as total_users,
       COUNT(username) as users_with_username,
       COUNT(*) - COUNT(username) as users_with_null_username
FROM users;
