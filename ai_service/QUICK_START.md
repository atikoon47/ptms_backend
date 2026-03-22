# PTMS AI Service - Quick Start

## 🚀 การรัน AI Service (5 นาที)

### ขั้นตอนที่ 1: เปิด Terminal
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms\ai_service"
```

### ขั้นตอนที่ 2: Activate Virtual Environment
```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

### ขั้นตอนที่ 3: รัน AI Service
```bash
python main.py
```

### ขั้นตอนที่ 4: ตรวจสอบ
เปิด browser ไปที่ http://localhost:8000

**ถ้าเห็นข้อความนี้ → สำเร็จ! ✅**
```json
{ "status": "PTMS AI Service running" }
```

---

## ⚠️ Troubleshooting

### Error: "Pose landmarker model not found"
**วิธีแก้:**
```bash
# ดาวน์โหลด model
curl -L -o models\pose_landmarker_lite.task ^
  https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
```

### Error: "No module named 'mediapipe'"
**วิธีแก้:**
```bash
pip install -r requirements.txt
```

### Error: "Port 8000 already in use"
**วิธีแก้:**
```bash
# หา process ที่ใช้ port 8000
netstat -ano | findstr :8000

# ปิด process (แทนที่ PID ด้วยตัวเลขที่ได้)
taskkill /PID <PID> /F
```

---

## 🧪 ทดสอบ AI Service

### ทดสอบด้วย curl
```bash
curl http://localhost:8000/
```

### ทดสอบด้วย API Docs
เปิด browser ไปที่: http://localhost:8000/docs

### ทดสอบ Upload วิดีโอ
```bash
curl -X POST "http://localhost:8000/analyze" \
  -F "file=@test_video.mp4" \
  -F "body_part=Elbow"
```

---

## 🛑 วิธีหยุด AI Service

กด `Ctrl + C` ใน terminal ที่รัน AI Service

---

## 📖 เอกสารเพิ่มเติม

- **Full Setup Guide:** PRODUCTION_SETUP_GUIDE.md
- **API Documentation:** http://localhost:8000/docs
- **README:** README.md
