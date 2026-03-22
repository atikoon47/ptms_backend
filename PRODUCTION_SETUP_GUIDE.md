# PTMS Production Setup Guide

## 🚀 การติดตั้งและรันระบบ Production (ใช้ของจริงทุกอย่าง)

ระบบ PTMS ประกอบด้วย 3 ส่วนหลัก:
1. **Database** - PostgreSQL
2. **Backend API** - NestJS (Port 3000)
3. **AI Service** - FastAPI + MediaPipe (Port 8000)
4. **Frontend** - React + Vite

---

## 📋 ข้อกำหนดระบบ

### Hardware Requirements
- **CPU:** Intel Core i5 หรือสูงกว่า (แนะนำ i7 สำหรับ AI processing)
- **RAM:** 8GB ขั้นต่ำ (แนะนำ 16GB)
- **Storage:** 10GB free space
- **GPU:** ไม่จำเป็น (MediaPipe ใช้ CPU)

### Software Requirements
- **Node.js:** v18.x หรือสูงกว่า
- **Python:** v3.8 - v3.10
- **PostgreSQL:** v12 หรือสูงกว่า
- **Git:** สำหรับ clone repository

---

## 🗄️ 1. ติดตั้ง Database (PostgreSQL)

### 1.1 ตรวจสอบการติดตั้ง
```bash
# ตรวจสอบว่า PostgreSQL รันอยู่หรือไม่
pg_ctl status

# หรือตรวจสอบ service
# Windows:
sc query postgresql-x64-15

# Linux/Mac:
sudo systemctl status postgresql
```

### 1.2 สร้าง Database
```bash
# เข้า psql
psql -U postgres

# สร้าง database
CREATE DATABASE ptms_UAT;

# ตรวจสอบ
\l
\q
```

### 1.3 Import Schema
```bash
# จาก folder ptms
psql -U postgres -d ptms_UAT -f ptms_schema_utf8.sql

# หรือใช้ pgAdmin:
# 1. เปิด pgAdmin
# 2. Connect to PostgreSQL
# 3. คลิกขวา ptms_UAT → Query Tool
# 4. เปิดไฟล์ ptms_schema_utf8.sql → Execute
```

### 1.4 Import ข้อมูลตัวอย่าง (Optional)
```bash
# Seed users
psql -U postgres -d ptms_UAT -f seed_users.sql

# Seed ข้อมูลทดสอบ
psql -U postgres -d ptms_UAT -f seed_uat_data.sql
```

---

## 🐍 2. ติดตั้ง AI Service (FastAPI + MediaPipe)

### 2.1 ไปที่ folder AI Service
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms\ai_service"
```

### 2.2 สร้าง Virtual Environment
```bash
# สร้าง virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Linux/Mac)
source venv/bin/activate
```

### 2.3 ติดตั้ง Dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 2.4 ตรวจสอบ Model File
```bash
# ตรวจสอบว่ามี model file หรือยัง
dir models\pose_landmarker_lite.task

# ถ้าไม่มี → ดาวน์โหลด
curl -L -o models\pose_landmarker_lite.task ^
  https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task

# หรือดาวน์โหลดผ่าน browser:
# https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
```

### 2.5 ทดสอบ AI Service
```bash
# รัน test script
python test_display.py
```

### 2.6 รัน AI Service
```bash
# รันเซิร์ฟเวอร์
python main.py

# หรือใช้ uvicorn โดยตรง
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2.7 ตรวจสอบ AI Service
เปิด browser ไปที่:
- **Health Check:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

**Expected Response:**
```json
{
  "status": "PTMS AI Service running"
}
```

---

## 🟢 3. ติดตั้ง Backend API (NestJS)

### 3.1 ไปที่ folder Backend
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
```

### 3.2 ติดตั้ง Dependencies
```bash
npm install
```

### 3.3 ตรวจสอบไฟล์ .env
```bash
# เปิดไฟล์ .env
DB_HOST=localhost
DB_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=1234
DB_NAME=ptms_UAT
JWT_SECRET=your_jwt_secret_key
AI_SERVICE_URL=http://localhost:8000
```

**⚠️ สำคัญ:** ต้องแน่ใจว่า `AI_SERVICE_URL` ชี้ไปที่ AI service

### 3.4 รัน Backend
```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

### 3.5 ตรวจสอบ Backend API
เปิด browser ไปที่:
- **API:** http://localhost:3000
- **Health Check:** http://localhost:3000/health
- **Swagger Docs:** http://localhost:3000/api

**Expected Response (Health Check):**
```json
{
  "status": "healthy",
  "timestamp": "2026-03-23T10:00:00.000Z",
  "services": {
    "backend": "running",
    "ai_service": {
      "status": "connected",
      "url": "http://localhost:8000",
      "response": { "status": "PTMS AI Service running" }
    }
  }
}
```

---

## 🔵 4. ติดตั้ง Frontend (React + Vite)

### 4.1 ไปที่ folder Frontend
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\PTMS_Frontend\frontend"
```

### 4.2 ติดตั้ง Dependencies
```bash
npm install
```

### 4.3 ตรวจสอบไฟล์ .env
```bash
# เปิดไฟล์ .env
VITE_API_URL=http://localhost:3000
```

### 4.4 รัน Frontend
```bash
# Development mode
npm run dev

# Build สำหรับ Production
npm run build
npm run preview
```

### 4.5 เข้าใช้งานระบบ
เปิด browser ไปที่: http://localhost:5173

---

## ✅ 5. ตรวจสอบระบบทั้งหมด

### 5.1 Health Check Script
สร้างไฟล์ `check_health.bat` (Windows) หรือ `check_health.sh` (Linux/Mac):

**Windows (check_health.bat):**
```batch
@echo off
echo ========================================
echo PTMS System Health Check
echo ========================================
echo.

echo [1/4] Checking PostgreSQL...
pg_isready -h localhost -p 5432
if %errorlevel% neq 0 (
    echo ❌ PostgreSQL is NOT running
) else (
    echo ✅ PostgreSQL is running
)
echo.

echo [2/4] Checking AI Service (Port 8000)...
curl -s http://localhost:8000/ >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ AI Service is NOT running
    echo    Please run: python ai_service\main.py
) else (
    echo ✅ AI Service is running
)
echo.

echo [3/4] Checking Backend API (Port 3000)...
curl -s http://localhost:3000/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Backend API is NOT running
    echo    Please run: npm run start:dev
) else (
    echo ✅ Backend API is running
    curl -s http://localhost:3000/health
)
echo.

echo [4/4] Checking Frontend (Port 5173)...
curl -s http://localhost:5173/ >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Frontend is NOT running
    echo    Please run: npm run dev
) else (
    echo ✅ Frontend is running
)
echo.

echo ========================================
echo Health Check Complete
echo ========================================
pause
```

### 5.2 ทดสอบการ Upload วิดีโอ

1. **Login** เป็น Patient
2. **Upload วิดีโอ** ที่หน้า Patient Dashboard
3. **ตรวจสอบ** ว่าได้ AI score จริง (ไม่ใช่ mock)
4. **ตรวจสอบ Log** จาก Backend และ AI Service

**Backend Log ควรแสดง:**
```
[PatientVideo] Calling FastAPI analyze: { ... }
[PatientVideo] FastAPI result: { ai_score: 85, rom: 145, ... }
```

**AI Service Log ควรแสดง:**
```
[FastAPI] Saving file to: ./temp_videos/...
[FastAPI] Calling analyze_video with path=...
[FastAPI] analyze_video result: { ... }
```

---

## 🔧 6. Troubleshooting

### AI Service ไม่ทำงาน

**อาการ:** Backend แสดง error "AI analysis service unavailable"

**วิธีแก้:**
1. ตรวจสอบว่า AI service รันอยู่หรือไม่
   ```bash
   curl http://localhost:8000/
   ```

2. ตรวจสอบ model file
   ```bash
   dir ai_service\models\pose_landmarker_lite.task
   ```

3. ตรวจสอบ Python dependencies
   ```bash
   pip install -r requirements.txt --upgrade
   ```

4. ดู log จาก AI service
   ```bash
   # ใน terminal ที่รัน AI service
   # จะแสดง error โดยละเอียด
   ```

### Database Connection Failed

**อาการ:** Backend ไม่สามารถเชื่อมต่อ database

**วิธีแก้:**
1. ตรวจสอบว่า PostgreSQL รันอยู่หรือไม่
   ```bash
   pg_ctl status
   ```

2. ตรวจสอบ .env file
   ```bash
   DB_HOST=localhost
   DB_PORT=5432
   DATABASE_USERNAME=postgres
   DATABASE_PASSWORD=1234
   DB_NAME=ptms_UAT
   ```

3. ทดสอบเชื่อมต่อ
   ```bash
   psql -U postgres -d ptms_UAT
   ```

### Frontend ไม่สามารถเรียก API ได้

**อาการ:** Network error ใน browser console

**วิธีแก้:**
1. ตรวจสอบ VITE_API_URL ใน .env
   ```bash
   VITE_API_URL=http://localhost:3000
   ```

2. ตรวจสอบ CORS settings ใน Backend
   ```typescript
   // main.ts
   app.enableCors({
     origin: 'http://localhost:5173',
     credentials: true,
   });
   ```

3. Restart Frontend
   ```bash
   npm run dev
   ```

---

## 📊 7. ตรวจสอบข้อมูลใน Database

### ดู Patient Videos ทั้งหมด
```sql
SELECT 
  pv.id,
  p.full_name as patient_name,
  pv.body_part,
  pv.ai_score,
  pv.pt_score,
  pv.upload_date
FROM patient_video pv
JOIN patient p ON pv.patient_id = p.id
ORDER BY pv.upload_date DESC;
```

### ดูวิดีโอที่ยังไม่ตรวจ
```sql
SELECT 
  pv.id,
  p.full_name as patient_name,
  pv.body_part,
  pv.ai_score,
  pv.upload_date
FROM patient_video pv
JOIN patient p ON pv.patient_id = p.id
WHERE pv.pt_score IS NULL
ORDER BY pv.upload_date DESC;
```

### ดูวิดีโอที่ตรวจแล้ว
```sql
SELECT 
  pv.id,
  p.full_name as patient_name,
  pv.body_part,
  pv.ai_score,
  pv.pt_score,
  pv.pt_review,
  pv.reviewed_at
FROM patient_video pv
JOIN patient p ON pv.patient_id = p.id
WHERE pv.pt_score IS NOT NULL
ORDER BY pv.reviewed_at DESC;
```

### ดู Dashboard Statistics
```sql
-- จำนวน patient ทั้งหมด
SELECT COUNT(*) as total_patients FROM patient;

-- จำนวน video ทั้งหมด
SELECT COUNT(*) as total_videos FROM patient_video;

-- จำนวน video ที่รอตรวจ
SELECT COUNT(*) as pending_reviews 
FROM patient_video 
WHERE pt_score IS NULL;

-- จำนวน video ที่ตรวจแล้ว
SELECT COUNT(*) as completed_reviews 
FROM patient_video 
WHERE pt_score IS NOT NULL;

-- AI score เฉลี่ย
SELECT AVG(ai_score) as avg_ai_score 
FROM patient_video 
WHERE ai_score IS NOT NULL;

-- PT score เฉลี่ย
SELECT AVG(pt_score) as avg_pt_score 
FROM patient_video 
WHERE pt_score IS NOT NULL;
```

---

## 🎯 8. Production Deployment

### Environment Variables สำหรับ Production

**Backend (.env.production):**
```bash
DB_HOST=your-db-host.com
DB_PORT=5432
DATABASE_USERNAME=ptms_user
DATABASE_PASSWORD=secure_password_here
DB_NAME=ptms_production
JWT_SECRET=very_secure_random_string_here
AI_SERVICE_URL=http://your-ai-service.com:8000
NODE_ENV=production
```

**Frontend (.env.production):**
```bash
VITE_API_URL=https://your-api-domain.com
```

### Build สำหรับ Production

**Backend:**
```bash
npm run build
pm2 start dist/main.js --name ptms-backend
```

**Frontend:**
```bash
npm run build
# Deploy dist/ folder to web server (Nginx, Apache, etc.)
```

**AI Service:**
```bash
# ใช้ gunicorn สำหรับ production
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000
```

---

## 📝 9. User Accounts สำหรับทดสอบ

### Default Users (หลัง import seed_users.sql)

| Username | Password | Role |
|----------|----------|------|
| patient001 | password123 | Patient |
| pt_somchai | password123 | PT |
| admin | admin123 | Admin |

### การเข้าใช้งานครั้งแรก

1. เปิด http://localhost:5173
2. Login ด้วย patient001 / password123
3. Upload วิดีโอออกกำลังกาย
4. รอ AI analysis (3-5 นาที)
5. Logout
6. Login ด้วย pt_somchai / password123
7. ตรวจวิดีโอและให้คะแนน
8. Logout
9. Login ด้วย admin / admin123
10. ดูรายงานและสถิติ

---

## 🆘 10. Support

หากพบปัญหาหรือข้อผิดพลาด:

1. **ตรวจสอบ Logs:**
   - Backend: terminal ที่รัน `npm run start:dev`
   - AI Service: terminal ที่รัน `python main.py`
   - Database: PostgreSQL logs

2. **ตรวจสอบ Health Check:**
   ```bash
   curl http://localhost:3000/health
   ```

3. **ติดต่อทีมพัฒนา:**
   - สร้าง issue พร้อม log และขั้นตอนการ reproduce
   - แนบ screenshot ของ error
   - ระบุ environment (OS, versions)

---

## ✅ Checklist การติดตั้ง

- [ ] PostgreSQL ติดตั้งและรันอยู่
- [ ] Database `ptms_UAT` ถูกสร้าง
- [ ] Schema และ seed data ถูก import
- [ ] Python 3.8-3.10 ติดตั้งแล้ว
- [ ] AI Service dependencies ติดตั้งแล้ว
- [ ] Model file `pose_landmarker_lite.task` อยู่ใน folder models/
- [ ] AI Service รันที่ port 8000
- [ ] Node.js 18+ ติดตั้งแล้ว
- [ ] Backend dependencies ติดตั้งแล้ว
- [ ] Backend .env ถูกต้อง
- [ ] Backend รันที่ port 3000
- [ ] Frontend dependencies ติดตั้งแล้ว
- [ ] Frontend .env ถูกต้อง
- [ ] Frontend รันที่ port 5173
- [ ] ทดสอบ upload วิดีโอและได้ AI score จริง
- [ ] ทดสอบ PT review และ save ลง database

---

**🎉 ยินดีด้วย! ระบบ PTMS พร้อมใช้งานแล้ว**
