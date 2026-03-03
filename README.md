# PTMS Backend — Physical Therapy Management System

## 🚀 วิธีติดตั้งและรัน

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. สร้างไฟล์ .env
cp .env.example .env
# แก้ไขค่า DB_PORT, DATABASE_USERNAME, DATABASE_PASSWORD, DB_NAME, JWT_SECRET

# 3. รัน Database Schema
psql -U <username> -d <dbname> -f ptms_final.sql

# 4. รัน Dev Server
npm run start:dev

# 5. เปิด Swagger
# http://localhost:3000/api
```

## 📦 Tech Stack

| เทคโนโลยี | ใช้ทำอะไร |
|---|---|
| NestJS | Backend Framework |
| TypeORM | ORM (Entity, Relations) |
| PostgreSQL | Database |
| JWT | Authentication |
| Multer | File Upload (Video) |
| Swagger | API Documentation |

---

## 🔐 Auth — `/auth`

### POST `/auth/register` — สมัครสมาชิก

```json
{
  "username": "dr_somchai",
  "password": "Pass1234",
  "email": "somchai@clinic.com",
  "role": "PT",
  "full_name": "Dr. Somchai Jai-dee",
  "phone_number": "081-111-2222"
}
```

**Response:**
```json
{
  "id": 1,
  "username": "dr_somchai",
  "email": "somchai@clinic.com",
  "user_role": "PT",
  "created_at": "2026-03-03T12:00:00.000Z"
}
```

> **Role ที่รองรับ:** `Patient`, `PT`, `Admin`, `Team PT`
> Register จะสร้าง row ใน `users` + ตาราง role อัตโนมัติ (pt / patient / staff)

---

### POST `/auth/signin` — เข้าสู่ระบบ

```json
{
  "username": "dr_somchai",
  "password": "Pass1234"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

> นำ `access_token` ไปใส่ใน Swagger Authorize: `Bearer <token>`

---

## 🎥 PT Video — `/pt-video`

### POST `/pt-video` — อัปโหลดคลิปตัวอย่าง 🔒

**Content-Type:** `multipart/form-data`

| Field | Type | Required | ตัวอย่าง |
|---|---|---|---|
| `file` | File | ✅ | video.mp4 |
| `title` | string | ✅ | `Basic Elbow Flexion` |
| `body_part` | enum | ✅ | `Elbow` |

**Response:**
```json
{
  "id": 1,
  "pt_id": 1,
  "title": "Basic Elbow Flexion",
  "video_url": "uploads/pt_video/3b7d9b17.mp4",
  "body_part": "Elbow",
  "target_angle": null,
  "upload_date": "2026-03-03T12:00:00.000Z"
}
```

### GET `/pt-video` — ดูคลิปทั้งหมด
### GET `/pt-video/:id` — ดูคลิปตาม ID
### PATCH `/pt-video/:id` — แก้ไขคลิป
### DELETE `/pt-video/:id` — ลบคลิป

---

## 📋 Planing — `/planing`

### POST `/planing` — สร้างแผนการรักษา (Receipt Pattern) 🔒

```json
{
  "patient_id": 1,
  "plan_name": "Stroke Recovery: Week 1-4",
  "objective": "Improve Range of Motion (ROM) on right side",
  "end_date": "2026-04-01",
  "plan_items": [
    {
      "pt_video_id": 1,
      "body_part": "Elbow",
      "reps": 10,
      "sets": 3,
      "schedule": "Mon-Wed-Fri"
    },
    {
      "pt_video_id": 2,
      "body_part": "Knee",
      "reps": 15,
      "sets": 2,
      "schedule": "Everyday"
    }
  ]
}
```

**Response:**
```json
{
  "id": 1,
  "pt_id": 1,
  "patient_id": 1,
  "plan_name": "Stroke Recovery: Week 1-4",
  "objective": "Improve Range of Motion (ROM) on right side",
  "start_date": "2026-03-03",
  "end_date": "2026-04-01",
  "status": "ACTIVE"
}
```

> `plan_items` เป็น optional — สร้างแผนเปล่าก่อนแล้วเพิ่มท่าทีหลังได้

### GET `/planing` — ดูแผนทั้งหมด (พร้อม plan_items + pt)

**Response:**
```json
[
  {
    "id": 1,
    "plan_name": "Stroke Recovery: Week 1-4",
    "objective": "Improve ROM",
    "status": "ACTIVE",
    "pt": {
      "id": 1,
      "full_name": "Dr. Somchai Jai-dee"
    },
    "plan_items": [
      {
        "id": 1,
        "pt_video_id": 1,
        "body_part": "Elbow",
        "reps": 10,
        "sets": 3,
        "schedule": "Mon-Wed-Fri"
      }
    ]
  }
]
```

### GET `/planing/:id` — ดูรายละเอียดแผน
### PATCH `/planing/:id` — แก้ไขแผน
### DELETE `/planing/:id` — ลบแผน

---

## 📹 Patient Video — `/patient-video`

### POST `/patient-video` — อัปโหลดวิดีโอคนไข้ 🔒

**Content-Type:** `multipart/form-data`

| Field | Type | Required | ตัวอย่าง |
|---|---|---|---|
| `file` | File | ✅ | exercise.mp4 |
| `body_part` | enum | ✅ | `Elbow` |
| `planing_id` | number | ❌ | `1` |
| `pain_score` | number | ❌ | `3` (0-10) |

**Response:**
```json
{
  "id": 1,
  "patient_id": 1,
  "planing_id": 1,
  "video_url": "patient_uploads/patient_video/abc123.mp4",
  "body_part": "Elbow",
  "pain_score": 3,
  "ai_score": null,
  "angle_landmark": null,
  "analyzed_at": null,
  "pt_score": null,
  "pt_review": null,
  "reviewed_at": null,
  "upload_date": "2026-03-03T12:00:00.000Z"
}
```

### GET `/patient-video` — ดูวิดีโอทั้งหมด
### GET `/patient-video/:id` — ดูวิดีโอตาม ID
### PATCH `/patient-video/:id` — แก้ไข (PT Review)
### DELETE `/patient-video/:id` — ลบวิดีโอ

---

## 🏷️ Enum Values

### `body_part_type`
`Neck`, `Trunk`, `Shoulder`, `Elbow`, `Wrist`, `Hip`, `Knee`, `Ankle`

### `role_type`
`Admin`, `Patient`, `PT`, `Team PT`

### `gender_type`
`Male`, `Female`, `Other`

---

## 📁 โครงสร้างโปรเจค

```
src/
├── auth/           # Register, Signin, JWT
├── users/          # Users CRUD
├── pt/             # PT profile CRUD
├── patient/        # Patient profile CRUD
├── staff/          # Staff profile CRUD
├── pt_video/       # PT uploads reference videos (Multer)
├── planing/        # Treatment plans + plan_items (Receipt Pattern)
├── plan_item/      # Plan items (managed via planing)
├── patient_video/  # Patient uploads exercise videos (Multer)
└── enum/           # Shared enums
```

---

## 🔒 Endpoints ที่ต้องใช้ JWT

| Endpoint | วิธีใช้ |
|---|---|
| `POST /pt-video` | Authorize → Bearer token |
| `POST /planing` | Authorize → Bearer token |
| `POST /patient-video` | Authorize → Bearer token |
