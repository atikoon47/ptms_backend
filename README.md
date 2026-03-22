# PTMS Backend — Physical Therapy Management System

ระบบจัดการกายภาพบำบัด ประกอบด้วย NestJS Backend + FastAPI AI Service (MediaPipe)

---

## 🏗️ Tech Stack

| เทคโนโลยี | ใช้ทำอะไร |
|---|---|
| NestJS | Backend Framework |
| TypeORM | ORM (Entity, Relations) |
| PostgreSQL | Database |
| JWT | Authentication |
| Multer | File Upload (Video) |
| Swagger | API Documentation |
| FastAPI | AI Service (Python) |
| MediaPipe 0.10+ | Pose Landmark Detection (33 points) |
| OpenCV | Video Processing & Visualization |

---

## 📦 Installation

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.8+ with pip
- **PostgreSQL** 14+
- **Git**

### Quick Start

```bash
# Clone repository
git clone <repository-url>
cd ptms

# Install NestJS Backend
npm install

# Setup Python AI Service
cd ai_service
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
# Download model file (if not exists)
curl -L -o models\pose_landmarker_lite.task ^
  https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
cd ..

# Setup Database
cp .env.example .env
psql -U postgres -d ptms_db -f ptms_final.sql
```

---

## 🚀 Running the Services

### 1. FastAPI AI Service (Required First)

```bash
cd ai_service
venv\Scripts\activate  # If using virtual environment
python main.py
```

**AI Service will run at:** `http://localhost:8000`
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/

> ⚠️ **Must start AI Service before NestJS** - Video analysis will fail if AI service is not running.

### 2. NestJS Backend

```bash
# In another terminal
npm run start:dev
```

**Backend will run at:** `http://localhost:3000`
- **Swagger UI:** http://localhost:3000/api
- **Health Check:** http://localhost:3000/health

---

## 📋 AI Service Details

For detailed AI Service documentation, see [`ai_service/README.md`](ai_service/README.md)

### Key Features

- **33-Point Pose Detection** - Full body landmark tracking
- **8 Body Parts Analysis** - Elbow, Shoulder, Knee, Hip, Ankle, Wrist, Neck, Trunk
- **ROM Calculation** - Min/Max angles and Range of Motion
- **AI Scoring** - Compare patient performance against PT reference
- **Real-time Visualization** - Optional skeleton overlay (display mode)

### Supported Models

| Model | Size | Accuracy | Speed |
|-------|------|----------|-------|
| `lite` (default) | 5.6 MB | Good | Fast (~30 FPS) |
| `full` | 25 MB | Better | Medium (~20 FPS) |
| `heavy` | 65 MB | Best | Slow (~10 FPS) |

### AI Score Calculation

```
AI Score = (Patient ROM / Target ROM) × 100

- Score = 100: Patient meets or exceeds target
- Score < 100: Patient below target (proportional)
- Score = null: Patient exceeds by >10% (possible incorrect form)
```

---

## 🔄 Full System Flow (Register → PT Review)

### Step 1: สมัครสมาชิก

**PT Register:**
```bash
POST /auth/register
{
  "username": "dr_somchai",
  "password": "Pass1234",
  "email": "somchai@clinic.com",
  "role": "PT",
  "full_name": "Dr. Somchai Jai-dee",
  "phone_number": "081-111-2222"
}
```

**Patient Register:**
```bash
POST /auth/register
{
  "username": "patient_bob",
  "password": "Pass1234",
  "role": "Patient",
  "full_name": "Mr. Bob Smith"
}
```

### Step 2: Login → รับ JWT Token

```bash
POST /auth/signin
{
  "username": "dr_somchai",
  "password": "Pass1234"
}
# → { "access_token": "eyJhbGciOi..." }
```

> นำ `access_token` ไปใส่ใน Swagger Authorize: `Bearer <token>`

### Step 3: PT อัปโหลดคลิปตัวอย่าง

```bash
POST /pt-video   🔒 (PT Token)
Content-Type: multipart/form-data

file: elbow_example.mp4
title: "Basic Elbow Flexion"
body_part: "Elbow"
```

**ระบบทำงาน (Auto):**
1. บันทึกไฟล์ → `uploads/pt_video/`
2. เรียก FastAPI `/analyze` → MediaPipe วิเคราะห์ ROM
3. บันทึก `target_angle` (ROM) ลง DB

```json
// Response
{
  "id": 1,
  "title": "Basic Elbow Flexion",
  "body_part": "Elbow",
  "target_angle": 147.3,
  "video_url": "uploads/pt_video/abc123.mp4"
}
```

### Step 4: PT สร้างแผนการรักษา

```bash
POST /planing   🔒 (PT Token)
{
  "patient_id": 1,
  "plan_name": "Stroke Recovery: Week 1-4",
  "objective": "Improve ROM on right side",
  "end_date": "2026-04-01",
  "plan_items": [
    { "pt_video_id": 1, "body_part": "Elbow", "reps": 10, "sets": 3, "schedule": "Mon-Wed-Fri" },
    { "pt_video_id": 2, "body_part": "Knee", "reps": 15, "sets": 2, "schedule": "Everyday" }
  ]
}
```

### Step 5: Patient อัปโหลดคลิปออกกำลังกาย

```bash
POST /patient-video   🔒 (Patient Token)
Content-Type: multipart/form-data

file: exercise.mp4
body_part: "Elbow"
planing_id: 1       ← optional แต่แนะนำ (ใช้ดึง target_angle)
pain_score: 3        ← optional (0-10)
```

**ระบบทำงาน (Auto):**
1. บันทึกไฟล์ → `patient_uploads/patient_video/`
2. ดึง `target_angle` จาก pt_video (ผ่าน plan_item)
3. เรียก FastAPI `/analyze` พร้อมส่ง `target_rom`
4. FastAPI คำนวณ `ai_score = (patient_ROM / target_ROM) × 100`
5. Update `ai_score`, `angle_landmark`, `analyzed_at` ลง DB

```json
// Response
{
  "id": 1,
  "body_part": "Elbow",
  "pain_score": 3,
  "ai_score": 78,
  "angle_landmark": {
    "body_part": "Elbow",
    "max_angle": 177.5,
    "min_angle": 30.2,
    "rom": 147.3,
    "total_frames_analyzed": 926,
    "frames": [...]
  },
  "analyzed_at": "2026-03-06T01:00:00.000Z"
}
```

### Step 6: PT Review ผลวิดีโอ

```bash
PATCH /patient-video/:id/review   🔒 (PT Token)
{
  "pt_score": 85,
  "pt_review": "Good ROM improvement! Keep your back straight next time."
}
```

**ระบบตรวจสอบ:**
- ต้องเป็น PT Token เท่านั้น
- PT ต้องเป็นคนที่รับผิดชอบ patient นี้

```json
// Response
{
  "id": 1,
  "ai_score": 78,
  "pt_score": 85,
  "pt_review": "Good ROM improvement!",
  "reviewed_at": "2026-03-06T02:00:00.000Z"
}
```

---

## 🏗️ Project Structure

```
ptms/
├── src/
│   ├── auth/           # Register, Signin, JWT Strategy
│   ├── users/          # Users CRUD
│   ├── pt/             # PT profile CRUD
│   ├── patient/        # Patient profile CRUD
│   ├── staff/          # Staff/Admin profile CRUD
│   ├── pt_video/       # PT uploads reference videos → FastAPI → target_angle
│   ├── planing/        # Treatment plans (Master)
│   ├── plan_item/      # Plan items (Detail)
│   ├── patient_video/  # Patient videos → FastAPI → ai_score + PT review
│   └── enum/           # Shared enums (body_part, role, gender)
├── ai_service/
│   ├── main.py         # FastAPI app (POST /analyze)
│   ├── README.md       # AI Service documentation
│   ├── requirements.txt
│   ├── models/
│   │   └── pose_landmarker_lite.task  # MediaPipe model (5.6 MB)
│   └── service/
│       └── ai_service.py  # MediaPipe logic (analyze_video, calculate_ai_score)
├── patient_uploads/    # Patient video storage
├── uploads/            # PT video storage
├── ptms_final.sql      # Database schema + mock data
└── .env.example        # Environment variables template
```

---

## 🏷️ Enum Values

### `body_part_type`
`Neck` | `Trunk` | `Shoulder` | `Elbow` | `Wrist` | `Hip` | `Knee` | `Ankle`

### `role_type`
`Admin` | `Patient` | `PT` | `Team PT`

### `gender_type`
`Male` | `Female` | `Other`

---

## 🔒 Endpoints ที่ต้องใช้ JWT

| Endpoint | ใคร | หมายเหตุ |
|---|---|---|
| `POST /pt-video` | PT | อัปโหลดคลิปตัวอย่าง |
| `POST /planing` | PT | สร้างแผนการรักษา |
| `POST /patient-video` | Patient | อัปโหลดคลิปออกกำลังกาย |
| `PATCH /patient-video/:id/review` | PT | ให้คะแนน + review |

---

## ⚙️ Environment Variables (.env)

```env
DB_HOST=localhost
DB_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=yourpassword
DB_NAME=ptms_db
JWT_SECRET=your_jwt_secret_key
```

---

## 🤖 AI Service API Reference

### POST `/analyze`

Analyze video for pose estimation and angle measurement.

| Field | Type | Required |
|---|---|---|
| `file` | video file | ✅ |
| `body_part` | string | ✅ (`Elbow`, `Knee`, etc.) |
| `target_rom` | float | ❌ (ถ้าส่งมาจะคำนวณ ai_score) |

**Response:**
```json
{
  "rom": 147.3,
  "ai_score": 78.5,
  "angle_landmark": {
    "body_part": "Elbow",
    "max_angle": 177.5,
    "min_angle": 30.2,
    "rom": 147.3,
    "total_frames_analyzed": 926
  },
  "analyzed_at": "2026-03-06T01:00:00.000Z"
}
```

### ROM Warning

- `rom < 10` → อาจเลือก body_part ไม่ตรงกับท่าในคลิป
- `patient_rom > target_rom × 1.1` → ท่าอาจผิดหรือขยับเกินปกติ

---

## 🔧 Troubleshooting

### AI Service Issues

**Error: "module 'mediapipe' has no attribute 'solutions'"**
```bash
cd ai_service
pip install "mediapipe>=0.10.0,<0.11.0" --force-reinstall
```

**Error: "Pose landmarker model not found"**
```bash
cd ai_service
curl -L -o models\pose_landmarker_lite.task ^
  https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
```

### Backend Issues

**Database connection failed**
```bash
# Check PostgreSQL is running
pg_ctl status

# Verify .env configuration
cat .env
```

---

## 📚 Additional Documentation

- [AI Service README](ai_service/README.md) - Detailed AI Service documentation
- [MediaPipe Fix Summary](ai_service/MEDIAPIPE_FIX_SUMMARY.md) - Technical details on MediaPipe 0.10+ migration
