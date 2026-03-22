# ✅ Quick Start Guide - PTMS

**Last Updated:** March 22, 2026

---

## 🚀 Quick Start (3 Steps)

### Step 1: Initialize Database with Default Users

```bash
# Navigate to backend folder
cd ptms

# Import schema first
psql -U postgres -d ptms_db -f ptms_final.sql

# Import default user accounts (THIS IS REQUIRED FOR LOGIN)
psql -U postgres -d ptms_db -f seed_users.sql
```

### Step 2: Start All Services

Open **3 separate terminals**:

```bash
# Terminal 1 - AI Service
cd ptms/ai_service
venv\Scripts\activate
python main.py
```

```bash
# Terminal 2 - Backend
cd ptms
npm run start:dev
```

```bash
# Terminal 3 - Frontend
cd PTMS_Frontend/frontend
npm run dev
```

### Step 3: Login to Application

Open browser: **http://localhost:5173**

Use any of the default accounts below:

---

## 👥 Default User Accounts

All accounts use the same password: **`Password123!`**

| Username | Password | Role | Email | Use Case |
|----------|----------|------|-------|----------|
| `admin` | Password123! | Admin | admin@ptms.com | System administration |
| `dr_somchai` | Password123! | PT | somchai@clinic.com | Physical therapist |
| `nurse_jane` | Password123! | Team PT | jane@clinic.com | Assistant/nurse |
| `patient_bob` | Password123! | Patient | bob.smith@email.com | Patient |

---

## 🎯 Quick Test Scenarios

### Scenario 1: Patient Uploads Exercise Video

1. **Login as Patient**
   - Username: `patient_bob`
   - Password: `Password123!`

2. **Navigate to Exercises**
   - Click on "Exercises" in sidebar
   - Select an exercise (e.g., "ยืดกล้ามเนื้อต้นขา")

3. **Upload Video**
   - Click "อัปโหลดคลิป"
   - Select a video file (any MP4 file)
   - Set pain score (optional)
   - Wait for AI analysis

4. **View Results**
   - AI score will appear after analysis
   - View angle measurements

### Scenario 2: PT Creates Treatment Plan

1. **Login as PT**
   - Username: `dr_somchai`
   - Password: `Password123!`

2. **View Dashboard**
   - See patient list
   - Check pending reviews

3. **Create Treatment Plan**
   - Go to Patients → Select Patient
   - Click "Create Treatment Plan"
   - Add exercises from library
   - Upload reference video (optional)
   - Set reps, sets, frequency
   - Save plan

4. **Review Patient Videos**
   - Go to Review section
   - Select patient video
   - Watch video
   - Assign PT score (0-100)
   - Add feedback comments
   - Submit review

### Scenario 3: Admin User Management

1. **Login as Admin**
   - Username: `admin`
   - Password: `Password123!`

2. **Manage Users**
   - Go to User Management
   - View all users
   - Edit user details
   - Activate/deactivate accounts

---

## 🔧 Troubleshooting

### Can't Login?

**Problem:** "Invalid username or password"

**Solution:**
```bash
# Re-run the seed script
cd ptms
psql -U postgres -d ptms_db -f seed_users.sql
```

**Verify users exist:**
```bash
psql -U postgres -d ptms_db -c "SELECT username, user_role FROM users;"
```

Expected output:
```
   username    | user_role 
---------------+-----------
 admin         | Admin
 dr_somchai    | PT
 nurse_jane    | Team PT
 patient_bob   | Patient
```

### AI Service Not Working?

**Problem:** Video upload succeeds but no AI score

**Solution:**
```bash
# Check if AI service is running
curl http://localhost:8000

# Should return: {"status":"PTMS AI Service running"}

# If not running:
cd ptms/ai_service
venv\Scripts\activate
python main.py
```

### Database Connection Failed?

**Problem:** Backend shows "ECONNREFUSED 127.0.0.1:5432"

**Solution:**
```bash
# Windows: Start PostgreSQL service
net start postgresql-x64-14

# Check if running
psql -U postgres -l
```

### CORS Error in Browser Console?

**Problem:** "Access to XMLHttpRequest blocked by CORS policy"

**Symptoms:**
- Login button doesn't work
- Error in browser console (F12)
- Network tab shows failed request

**Solution:**
```bash
# 1. Check main.ts has CORS configuration
cd ptms
# Open src/main.ts - should have cors: { origin: [...] } config

# 2. Restart backend
npm run start:dev

# 3. Clear browser cache
# Press Ctrl+Shift+Delete or use Incognito mode

# 4. Verify frontend URL matches CORS config
# Default: http://localhost:5173
```

**If still not working:**
- Check `ptms/src/main.ts` has CORS enabled
- Verify frontend is running on port 5173
- Try restarting both backend and frontend

---

## 📝 Password Change (Optional)

To change default password for security:

### Option 1: Via Registration (Recommended)

1. Register new account via UI
2. Use your own password
3. Delete default account if needed

### Option 2: Direct Database Update

```bash
# Generate new hash
node -e "const bcrypt = require('bcrypt'); console.log(bcrypt.hashSync('YourNewPassword!', 10));"

# Update in database
psql -U postgres -d ptms_db
UPDATE users SET password_hash = 'NEW_HASH_HERE' WHERE username = 'admin';
```

---

## 🎯 Next Steps

After verifying login works:

1. **Explore Dashboard** - Each role has different views
2. **Create Test Data** - Upload videos, create plans
3. **Test AI Analysis** - Upload exercise videos
4. **Review Workflows** - PT review process
5. **Check API Docs** - http://localhost:3000/api

---

## 📚 Additional Resources

- **Full Setup Guide:** [`SETUP_GUIDE.md`](SETUP_GUIDE.md)
- **Integration Report:** [`INTEGRATION_FIXES_SUMMARY.md`](INTEGRATION_FIXES_SUMMARY.md)
- **API Documentation:** http://localhost:3000/api (Swagger UI)

---

## ⚠️ Important Notes

1. **Change passwords in production** - Default passwords are for development only
2. **Backup database** - Before running seed scripts on existing data
3. **AI Service required** - Video analysis won't work without it
4. **Port conflicts** - Ensure ports 3000, 5173, 8000 are free

---

**Support:** For issues, check [`SETUP_GUIDE.md`](SETUP_GUIDE.md) Troubleshooting section.
