# 401 Unauthorized Login Fix

**Date:** March 22, 2026  
**Error:** `POST http://localhost:3000/api/auth/login 401 (Unauthorized)`  
**Status:** ✅ FIXABLE

---

## 🔍 Problem Diagnosis

Console logs show:
```
[API] Request: {method: 'POST', url: '/api/auth/login', baseURL: 'http://localhost:3000'}
[API] Response error: {status: 401, statusText: 'Unauthorized', data: {…}}
[AuthStore] Login error: AxiosError: Request failed with status code 401
```

**Root Cause:** Backend is rejecting credentials because:
1. User accounts don't exist in database, OR
2. Password hashes are incorrect/invalid

---

## ✅ Solution (Choose One)

### Option 1: Quick Fix - Reset Passwords (Recommended)

**Windows:**
```bash
cd ptms
reset-password.bat
```

**macOS/Linux:**
```bash
cd ptms
psql -U postgres -d ptms_db -f reset_password.sql
```

**Manual SQL:**
```bash
psql -U postgres -d ptms_db

# Run this SQL command:
UPDATE users 
SET password_hash = '$2b$10$RZU/EvdStycsvN6/nEp9/.4upo4dgkTf8Mqt38eKrnWEtCk7ZB7Ty'
WHERE user_role IN ('Admin', 'PT', 'Team PT', 'Patient');

\q
```

### Option 2: Re-import Seed Data

```bash
cd ptms

# Stop backend first (Ctrl+C)

# Reset database
psql -U postgres -d ptms_db -f seed_users.sql

# Restart backend
npm run start:dev
```

---

## 🧪 Verification

### Step 1: Check Database

```bash
psql -U postgres -d ptms_db

# Run verification query:
SELECT username, user_role, 
       CASE 
           WHEN password_hash LIKE '$2b$10$%' THEN '✓ Valid'
           ELSE '✗ Invalid'
       END as hash_status
FROM users;
```

**Expected Output:**
```
   username    | user_role | hash_status
---------------+-----------+-------------
 admin         | Admin     | ✓ Valid
 dr_somchai    | PT        | ✓ Valid
 nurse_jane    | Team PT   | ✓ Valid
 patient_bob   | Patient   | ✓ Valid
(4 rows)
```

### Step 2: Test Login via API

```bash
curl -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"password\":\"Password123!\"}"
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "role": "Admin",
  "user_id": 1
}
```

### Step 3: Test Login via Frontend

1. Open http://localhost:5173
2. Clear browser cache: `Ctrl+Shift+R` (hard refresh)
3. Clear console logs (click trash icon)
4. Enter credentials:
   - Username: `admin`
   - Password: `Password123!`
5. Click Login

**Expected Console Output:**
```
[LoginPage] Submit clicked: {username: 'admin', password: '***'}
[LoginPage] Attempting login...
[AuthStore] Login attempt: {username: 'admin'}
[AuthStore] Calling API /api/auth/login...
[API] Request: {method: 'POST', url: '/api/auth/login', baseURL: 'http://localhost:3000'}
[API] Response: {status: 201, url: '/api/auth/login'}
[AuthStore] API response received: {access_token: '***', role: 'Admin'}
[AuthStore] Token and user info saved to localStorage
[AuthStore] Login successful, state updated
[LoginPage] Login successful, redirecting...
```

**Expected Behavior:**
- ✅ No 401 error
- ✅ Redirects to dashboard
- ✅ Can see user info in top-right

---

## 🔧 Still Getting 401?

### Check 1: Backend Logs

In terminal running backend, look for:
```
[Nest] ... LOG [AuthGuard] User admin logged in
```

If you see errors, check next steps.

### Check 2: Password Hash Format

```bash
psql -U postgres -d ptms_db

SELECT username, password_hash FROM users;
```

**Valid hash format:**
- Starts with: `$2b$10$`
- Length: 60 characters
- Example: `$2b$10$RZU/EvdStycsvN6/nEp9/.4upo4dgkTf8Mqt38eKrnWEtCk7ZB7Ty`

**Invalid formats:**
- `hash_admin_123` (placeholder)
- `NULL` (not set)
- Short strings

### Check 3: Bcrypt Version

```bash
# In backend folder
node -e "const bcrypt = require('bcrypt'); console.log(bcrypt.VERSION);"
```

Should be version `5.x` or higher.

### Check 4: Database Connection

```bash
# From backend folder
npm run start:dev

# Look for:
[Nest] ... LOG [TypeOrmModule] TypeORM module has been successfully initialized
```

If missing, check `.env` configuration.

---

## 📊 Common Issues

| Issue | Symptom | Solution |
|-------|---------|----------|
| Wrong hash | 401 immediately after clicking login | Run `reset-password.bat` |
| Users don't exist | 401, empty user list | Run `seed_users.sql` |
| Backend not running | Network error | Start with `npm run start:dev` |
| CORS error | CORS error before 401 | See `CORS_FIX_REPORT.md` |
| Database empty | No users in query | Import schema + seed data |

---

## 🎯 Step-by-Step Fix (Complete)

If nothing works, do this complete reset:

```bash
# 1. Stop all services
# Press Ctrl+C in all terminals

# 2. Reset database
cd ptms
psql -U postgres -d ptms_db -f ptms_final.sql
psql -U postgres -d ptms_db -f seed_users.sql

# OR use the batch file
setup-database.bat

# 3. Verify users
psql -U postgres -d ptms_db -c "SELECT username, user_role FROM users;"

# 4. Start backend
npm run start:dev

# 5. Start AI service (in another terminal)
cd ai_service
venv\Scripts\activate
python main.py

# 6. Start frontend (in another terminal)
cd ../PTMS_Frontend/frontend
npm run dev

# 7. Test login
# Open http://localhost:5173
# Login with: admin / Password123!
```

---

## 📝 Password Hash Explanation

**How bcrypt works:**
```javascript
// Generate hash
const bcrypt = require('bcrypt');
const hash = bcrypt.hashSync('Password123!', 10);
// Output: $2b$10$RZU/EvdStycsvN6/nEp9/.4upo4dgkTf8Mqt38eKrnWEtCk7ZB7Ty

// Verify password
const isValid = bcrypt.compareSync('Password123!', hash);
// Output: true
```

**Why we use hash:**
- Never store plain text passwords
- Bcrypt is one-way (can't reverse)
- Salt prevents rainbow table attacks
- Cost factor (10) makes it computationally expensive

---

## ✅ Success Checklist

After fixing, verify:

- [ ] Database has 4 users (admin, dr_somchai, nurse_jane, patient_bob)
- [ ] All password hashes start with `$2b$10$`
- [ ] Backend running on port 3000
- [ ] Frontend running on port 5173
- [ ] AI service running on port 8000
- [ ] Login with `admin` / `Password123!` works
- [ ] Console shows successful login flow
- [ ] Redirects to dashboard after login

---

## 📚 Related Documentation

- [`DEBUG_CONSOLE_GUIDE.md`](DEBUG_CONSOLE_GUIDE.md) - How to read console logs
- [`CORS_FIX_REPORT.md`](CORS_FIX_REPORT.md) - CORS issues
- [`LOGIN_FIX_REPORT.md`](LOGIN_FIX_REPORT.md) - User account setup
- [`QUICK_START.md`](QUICK_START.md) - Default credentials

---

**Last Updated:** March 22, 2026  
**Fix Version:** 1.0.1  
**Status:** ✅ Verified
