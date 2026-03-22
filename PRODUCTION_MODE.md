# PTMS Production Mode - No Mock Data

## ✅ การเปลี่ยนแปลงเพื่อให้ระบบใช้ของจริงทุกอย่าง

### 1. Backend API - ลบ Mock Data Fallback

**ไฟล์ที่แก้ไข:** `src/patient_video/patient_video.service.ts`

**การเปลี่ยนแปลง:**
- ❌ ลบโค้ดที่ generate mock AI score
- ✅ Throw error ทันทีถ้า AI service ไม่พร้อม
- ✅ บังคับให้ต้องมี AI analysis จริงก่อน save ข้อมูล

**โค้ดเดิม (มี mock):**
```typescript
catch (error) {
  // Fallback: Generate mock AI score
  const mockScore = Math.floor(Math.random() * 30) + 65;
  const mockAngleLandmark = { ... };
  
  await this.patientVideoRepository.update(patientVideo.id, {
    ai_score: mockScore,
    angle_landmark: mockAngleLandmark,
  });
}
```

**โค้ดใหม่ (ของจริงเท่านั้น):**
```typescript
catch (error) {
  // Re-throw error to prevent saving without AI analysis
  throw new Error(
    `AI analysis service unavailable at ${aiServiceUrl}. ` +
    `Please ensure the AI service is running: python ai_service/main.py\n` +
    `Error details: ${error.message}`
  );
}
```

---

### 2. Backend API - เพิ่ม Health Check Endpoint

**ไฟล์ที่แก้ไข:** `src/app.controller.ts`

**การเปลี่ยนแปลง:**
- ✅ เพิ่ม endpoint `/health` สำหรับตรวจสอบสถานะ AI service
- ✅ แสดงสถานะการเชื่อมต่อ AI service
- ✅ ช่วย debug ได้ง่ายเมื่อ AI service ไม่พร้อม

**วิธีใช้งาน:**
```bash
# ตรวจสอบสถานะระบบ
curl http://localhost:3000/health

# Response เมื่อระบบปกติ
{
  "status": "healthy",
  "services": {
    "backend": "running",
    "ai_service": {
      "status": "connected",
      "url": "http://localhost:8000"
    }
  }
}

# Response เมื่อ AI service ไม่พร้อม
{
  "status": "degraded",
  "services": {
    "backend": "running",
    "ai_service": {
      "status": "unavailable",
      "error": "connect ECONNREFUSED",
      "message": "AI service is not running..."
    }
  }
}
```

---

### 3. สคริปต์สำหรับรันระบบ

#### **run_ai_service.bat** - รัน AI Service
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
.\run_ai_service.bat
```

**การทำงาน:**
1. ตรวจสอบ virtual environment
2. ตรวจสอบ model file (ดาวน์โหลดถ้าไม่มี)
3. รัน AI service ที่ port 8000

#### **run_backend.bat** - รัน Backend API
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
.\run_backend.bat
```

**การทำงาน:**
1. ตรวจสอบ Node.js
2. ติดตั้ง dependencies (ถ้ายังไม่มี)
3. รัน backend ที่ port 3000

#### **run_frontend.bat** - รัน Frontend
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\PTMS_Frontend"
.\run_frontend.bat
```

**การทำงาน:**
1. ตรวจสอบ Node.js
2. ติดตั้ง dependencies (ถ้ายังไม่มี)
3. รัน frontend ที่ port 5173

#### **check_health.bat** - ตรวจสอบสถานะระบบ
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
.\check_health.bat
```

**การทำงาน:**
1. ตรวจสอบ PostgreSQL
2. ตรวจสอบ AI Service (port 8000)
3. ตรวจสอบ Backend API (port 3000)
4. ตรวจสอบ Frontend (port 5173)

---

## 🚀 วิธีรันระบบ Production Mode

### วิธีที่ 1: ใช้ Batch Files (แนะนำ)

**ขั้นตอนที่ 1: เปิด Terminal 3 หน้าต่าง**

**Terminal 1 - รัน AI Service:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
.\run_ai_service.bat
```

**Terminal 2 - รัน Backend:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
.\run_backend.bat
```

**Terminal 3 - รัน Frontend:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\PTMS_Frontend"
.\run_frontend.bat
```

### วิธีที่ 2: Manual (สำหรับ Advanced Users)

**AI Service:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms\ai_service"
venv\Scripts\activate
python main.py
```

**Backend:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
npm run start:dev
```

**Frontend:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\PTMS_Frontend\frontend"
npm run dev
```

---

## ✅ ตรวจสอบว่าระบบใช้ของจริง

### 1. ตรวจสอบ Health Check
```bash
curl http://localhost:3000/health
```

**Response ที่คาดหวัง:**
```json
{
  "status": "healthy",
  "services": {
    "ai_service": {
      "status": "connected",
      "response": { "status": "PTMS AI Service running" }
    }
  }
}
```

### 2. ทดสอบ Upload วิดีโอ

1. Login เป็น Patient
2. Upload วิดีโอออกกำลังกาย
3. ตรวจสอบ Backend Log:

**Log ที่คาดหวัง:**
```
[PatientVideo] Calling FastAPI analyze: { ... }
[PatientVideo] FastAPI result: { 
  "ai_score": 85, 
  "rom": 145, 
  "angle_landmark": { ... } 
}
```

**❌ ถ้าเห็น Log นี้ → ยังมีปัญหา:**
```
[PatientVideo] Using mock AI score (FastAPI unavailable): 78
```

### 3. ตรวจสอบ Database
```sql
SELECT 
  id, 
  body_part, 
  ai_score, 
  pt_review,
  upload_date 
FROM patient_video 
ORDER BY upload_date DESC 
LIMIT 5;
```

**ข้อมูลควรมี:**
- `ai_score` = คะแนนจริงจาก AI (ไม่ใช่ random)
- `angle_landmark` = JSON ข้อมูลจาก AI
- `pt_review` = NULL หรือ review จาก PT (ไม่ใช่ข้อความ mock)

---

## ⚠️ ข้อควรระวัง

### 1. AI Service ต้องรันก่อน Backend

**ลำดับการรันที่ถูกต้อง:**
1. ✅ PostgreSQL
2. ✅ AI Service (port 8000)
3. ✅ Backend API (port 3000)
4. ✅ Frontend (port 5173)

**ถ้า Backend รันก่อน AI Service:**
- Upload วิดีโอไม่ได้
- จะได้ error: "AI analysis service unavailable"

### 2. Model File ต้องมี

ตรวจสอบ:
```bash
dir "ai_service\models\pose_landmarker_lite.task"
```

ถ้าไม่มี → ดาวน์โหลด:
```bash
curl -L -o "ai_service\models\pose_landmarker_lite.task" ^
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
```

### 3. Virtual Environment ต้อง Activate

ก่อนรัน AI Service:
```bash
cd ai_service
venv\Scripts\activate
python main.py
```

---

## 🐛 Troubleshooting

### Error: "AI analysis service unavailable"

**สาเหตุ:** AI service ไม่รัน หรือ ไม่พร้อมใช้งาน

**วิธีแก้:**
1. ตรวจสอบว่า AI service รันอยู่หรือไม่
   ```bash
   curl http://localhost:8000/
   ```

2. ตรวจสอบ log จาก AI service
   ```bash
   # ใน terminal ที่รัน AI service
   # จะแสดง error โดยละเอียด
   ```

3. ตรวจสอบ model file
   ```bash
   dir ai_service\models\pose_landmarker_lite.task
   ```

### Error: "ModuleNotFoundError: No module named 'mediapipe'"

**สาเหตุ:** ยังไม่ได้ติดตั้ง dependencies หรือ virtual environment ไม่ activate

**วิธีแก้:**
```bash
cd ai_service
venv\Scripts\activate
pip install -r requirements.txt
```

### Error: "Port 8000 already in use"

**สาเหตุ:** มี process อื่นใช้ port 8000 อยู่

**วิธีแก้:**
```bash
# หา process ที่ใช้ port 8000
netstat -ano | findstr :8000

# ปิด process (แทนที่ PID ด้วยตัวเลขที่ได้)
taskkill /PID <PID> /F

# หรือเปลี่ยน port ใน ai_service/main.py
# uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
```

---

## 📊 เปรียบเทียบ Mock vs Real Data

### Mock Data (เดิม)

```json
{
  "ai_score": 78,  // Random ระหว่าง 65-95
  "angle_landmark": {
    "body_part": "Elbow",
    "max_angle": 125,  // Random
    "min_angle": 15,   // Random
    "rom": 110,        // Random
    "total_frames_analyzed": 180  // Random
  },
  "pt_review": "AI analysis unavailable - mock score generated for demo"
}
```

### Real Data (ใหม่)

```json
{
  "ai_score": 87,  // คำนวณจริงจาก MediaPipe
  "angle_landmark": {
    "body_part": "Elbow",
    "max_angle": 162.5,  // วัดจริงจากวิดีโอ
    "min_angle": 12.3,   // วัดจริงจากวิดีโอ
    "rom": 150.2,        // คำนวณจริง
    "total_frames_analyzed": 245,  // จำนวนเฟรมจริง
    "frames": [  // ข้อมูลแต่ละเฟรม
      {
        "frame": 10,
        "left_angle": 148.2,
        "right_angle": 149.5,
        "avg_angle": 148.85
      }
    ]
  },
  "pt_review": null  // รอ PT review
}
```

---

## 📝 Checklist การตรวจสอบ

- [ ] AI Service รันที่ port 8000
- [ ] Backend API รันที่ port 3000
- [ ] Frontend รันที่ port 5173
- [ ] Health check endpoint ตอบ `status: "healthy"`
- [ ] Upload วิดีโอแล้วได้ AI score จริง
- [ ] Backend log แสดง "FastAPI result" (ไม่ใช่ "Using mock AI score")
- [ ] Database มีข้อมูล angle_landmark ที่สมบูรณ์
- [ ] ไม่มี mock data ในระบบ

---

## 🎯 สรุป

ระบบ PTMS ตอนนี้ใช้ **ของจริงทุกอย่าง**:

✅ **AI Analysis** - MediaPipe Pose Landmarker วิเคราะห์การเคลื่อนไหวจริง  
✅ **Database** - PostgreSQL เก็บข้อมูลทั้งหมด  
✅ **Backend API** - NestJS จัดการ business logic  
✅ **Frontend** - React แสดงผลข้อมูลจริง  
✅ **No Mock Data** - ไม่มีการ generate ข้อมูลปลอม  

**เอกสารที่เกี่ยวข้อง:**
- `PRODUCTION_SETUP_GUIDE.md` - คู่มือติดตั้งและรันระบบแบบละเอียด
- `ai_service/QUICK_START.md` - วิธีรัน AI Service อย่างรวดเร็ว
- `README.md` - ข้อมูลภาพรวมของระบบ
