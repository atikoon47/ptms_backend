# PTMS Backend — Physical Therapy Management System

ระบบจัดการกายภาพบำบัด ประกอบด้วย NestJS Backend + FastAPI AI Service (MediaPipe)

---

## � Tech Stack

| เทคโนโลยี | ใช้ทำอะไร |
|---|---|
| NestJS | Backend Framework |
| TypeORM | ORM (Entity, Relations) |
| PostgreSQL | Database |
| JWT | Authentication |
| Multer | File Upload (Video) |
| Swagger | API Documentation |
| FastAPI | AI Service (Python) |
| MediaPipe | Pose Estimation & ROM Calculation |

---

## �🚀 วิธีติดตั้งและรัน

### 1. NestJS Backend

```bash
# ติดตั้ง dependencies
npm install

# สร้างไฟล์ .env (ดูตัวอย่างใน .env.example)
cp .env.example .env

# สร้าง Database
psql -U <username> -d <dbname> -f ptms_final.sql

# รัน Dev Server
npm run start:dev

# เปิด Swagger: http://localhost:3000/api
```

### 2. FastAPI AI Service

```bash
cd ai_service

# ติดตั้ง Python dependencies
pip install -r requirements.txt

# รัน AI Service
python main.py

# AI Service จะรันที่ http://localhost:8000
```

> ⚠️ **ต้องรัน FastAPI ก่อน NestJS** มิฉะนั้นการวิเคราะห์วิดีโอจะ fail (แต่ไม่ทำให้ระบบ crash)

---

## � Full System Flow (Register → PT Review)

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

## 🏗️ โครงสร้างโปรเจค

```
backend/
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
│   ├── requirements.txt
│   └── service/
│       └── ai_service.py  # MediaPipe logic (analyze_video, calculate_ai_score)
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

## 🤖 AI Service (FastAPI)

### POST `/analyze`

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
