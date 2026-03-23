# AI Criteria Scores - สรุปการปรับปรุง

## ✅ สรุป: AI Service มี Score Details ครบแล้ว!

### 📊 คะแนน 4 ด้านที่ AI Service คำนวณ:

1. **Form Accuracy** (ความถูกต้องของท่าทาง)
   - วัดจากความถูกต้องของ ROM
   - คะแนน 0-100

2. **Smoothness** (ความนุ่มนวลในการเคลื่อนไหว)
   - วัดจากความแปรปรวนของมุม
   - คะแนน 0-100

3. **Balance** (การทรงตัว)
   - เปรียบเทียบซ้าย-ขวา
   - คะแนน 0-100

4. **Consistency** (ความสม่ำเสมอของจังหวะ)
   - วัดจาก standard deviation
   - คะแนน 0-100

---

## 🔧 การแก้ไขที่ทำ:

### 1. ✅ **เพิ่ม Column ใน Entity**

**ไฟล์:** `src/patient_video/entities/patient_video.entity.ts`

```typescript
@Column({ type: 'jsonb', nullable: true })
criteria_scores: JSON;  // { form_accuracy, smoothness, balance, consistency }
```

---

### 2. ✅ **Update Service ให้ save ข้อมูล**

**ไฟล์:** `src/patient_video/patient_video.service.ts`

```typescript
await this.patientVideoRepository.update(patientVideo.id, {
  ai_score: aiResult.data.ai_score,
  angle_landmark: aiResult.data.angle_landmark,
  analyzed_at: aiResult.data.analyzed_at,
  criteria_scores: aiResult.data.criteria_scores || null,  // ← เพิ่มบรรทัดนี้
});
```

---

### 3. ✅ **Migration Database**

**ไฟล์:** `add_criteria_scores_column.sql`

```sql
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS criteria_scores JSONB;
```

**วิธีรัน:**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_criteria_scores_column.sql
```

---

## 📋 ขั้นตอนการติดตั้ง:

### ขั้นตอนที่ 1: Migration Database
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_criteria_scores_column.sql
```

**ตรวจสอบ:**
```sql
-- ดู column ที่เพิ่ม
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_video'
  AND column_name = 'criteria_scores';

-- ควรได้:
-- column_name     | data_type | is_nullable
-- criteria_scores | jsonb     | YES
```

---

### ขั้นตอนที่ 2: Restart Backend
```bash
# ใน terminal ที่รัน backend
# กด Ctrl+C แล้วรันใหม่
npm run start:dev
```

---

### ขั้นตอนที่ 3: ทดสอบ Upload วิดีโอ

1. เปิด http://localhost:5173
2. Login เป็น Patient
3. Upload วิดีโอ
4. รอ AI analysis

---

### ขั้นตอนที่ 4: ตรวจสอบ Database

```sql
-- ดู criteria_scores
SELECT 
  id,
  body_part,
  ai_score,
  criteria_scores,
  upload_date
FROM patient_video
ORDER BY upload_date DESC
LIMIT 5;
```

**ผลลัพธ์ที่คาดหวัง:**
```
id | body_part | ai_score | criteria_scores                                    | upload_date
---|-----------|----------|----------------------------------------------------|----------------
15 | Elbow     | 85       | {"form_accuracy": 78.5, "smoothness": 82.3, ...}   | 2026-03-23
```

---

## 🎯 วิธีใช้ข้อมูล Criteria Scores

### 1. **แสดงใน Frontend**

```typescript
// ตัวอย่าง: แสดงใน Patient Dashboard
{video.criteria_scores && (
  <div className="criteria-scores">
    <div>Form Accuracy: {video.criteria_scores.form_accuracy}/100</div>
    <div>Smoothness: {video.criteria_scores.smoothness}/100</div>
    <div>Balance: {video.criteria_scores.balance}/100</div>
    <div>Consistency: {video.criteria_scores.consistency}/100</div>
  </div>
)}
```

---

### 2. **แสดงใน PtReviewView**

```typescript
// ตัวอย่าง: แสดงเมื่อ PT ตรวจ
{activeVideo?.criteria_scores && (
  <div className="ai-scores">
    <h4>AI Score Details:</h4>
    <div className="score-grid">
      <ScoreCard 
        label="Form Accuracy" 
        value={activeVideo.criteria_scores.form_accuracy} 
      />
      <ScoreCard 
        label="Smoothness" 
        value={activeVideo.criteria_scores.smoothness} 
      />
      <ScoreCard 
        label="Balance" 
        value={activeVideo.criteria_scores.balance} 
      />
      <ScoreCard 
        label="Consistency" 
        value={activeVideo.criteria_scores.consistency} 
      />
    </div>
  </div>
)}
```

---

### 3. **คำนวณ Overall Score**

```typescript
// ตัวอย่าง: คำนวณคะแนนรวมจาก criteria scores
function calculateOverallScore(criteriaScores: {
  form_accuracy: number;
  smoothness: number;
  balance: number;
  consistency: number;
}): number {
  // ถ่วงน้ำหนักแต่ละด้าน
  const weights = {
    form_accuracy: 0.4,    // 40%
    smoothness: 0.3,       // 30%
    balance: 0.2,          // 20%
    consistency: 0.1,      // 10%
  };

  const overall = 
    criteriaScores.form_accuracy * weights.form_accuracy +
    criteriaScores.smoothness * weights.smoothness +
    criteriaScores.balance * weights.balance +
    criteriaScores.consistency * weights.consistency;

  return Math.round(overall);
}
```

---

## 📊 ตัวอย่างข้อมูล Criteria Scores

### วิดีโอคุณภาพดี:
```json
{
  "form_accuracy": 85.5,
  "smoothness": 88.2,
  "balance": 92.0,
  "consistency": 87.5
}
```

### วิดีโอคุณภาพปานกลาง:
```json
{
  "form_accuracy": 65.0,
  "smoothness": 58.3,
  "balance": 70.5,
  "consistency": 62.8
}
```

### วิดีโอคุณภาพต่ำ:
```json
{
  "form_accuracy": 45.0,
  "smoothness": 38.2,
  "balance": 52.0,
  "consistency": 41.5
}
```

---

## 🔍 การตรวจสอบ

### 1. **ตรวจสอบ AI Service Log**

```bash
# ใน terminal ที่รัน AI service
[FastAPI] analyze_video result: {
  "rom": 145.5,
  "ai_score": 85,
  "criteria_scores": {
    "form_accuracy": 78.5,
    "smoothness": 82.3,
    "balance": 88.0,
    "consistency": 85.2
  },
  ...
}
```

**ถ้าเห็น → AI service ส่งข้อมูลแล้ว! ✅**

---

### 2. **ตรวจสอบ Backend Log**

```bash
# ใน terminal ที่รัน backend
[PatientVideo] FastAPI result: {
  "ai_score": 85,
  "criteria_scores": {
    "form_accuracy": 78.5,
    "smoothness": 82.3,
    "balance": 88.0,
    "consistency": 85.2
  },
  ...
}
```

**ถ้าเห็น → Backend receive ข้อมูลแล้ว! ✅**

---

### 3. **ตรวจสอบ Database**

```sql
-- ดู criteria_scores
SELECT 
  id,
  criteria_scores->>'form_accuracy' as form_accuracy,
  criteria_scores->>'smoothness' as smoothness,
  criteria_scores->>'balance' as balance,
  criteria_scores->>'consistency' as consistency
FROM patient_video
WHERE criteria_scores IS NOT NULL
ORDER BY upload_date DESC;
```

**ถ้ามีข้อมูล → save ลง database แล้ว! ✅**

---

## 🎯 สรุป

### ✅ ไม่ต้องอัพเดท AI Service!

**เพราะ:**
- AI service มีฟังก์ชัน `calculate_criteria_scores` อยู่แล้ว
- คำนวณคะแนน 4 ด้านครบถ้วน
- ส่งกลับข้อมูลใน response แล้ว

### ✅ ต้องแก้ไข:

1. **Backend Entity** - เพิ่ม column `criteria_scores` ✅ เสร็จแล้ว
2. **Backend Service** - save ข้อมูลลง database ✅ เสร็จแล้ว
3. **Database** - รัน migration script ⚠️ **ต้องทำ!**
4. **Frontend** - แสดงข้อมูล (ถ้าต้องการ) ⚠️ **optional**

---

## 📝 Checklist

- [ ] รัน migration script (`add_criteria_scores_column.sql`)
- [ ] Restart Backend
- [ ] ทดสอบ upload วิดีโอ
- [ ] ตรวจสอบ database มี criteria_scores
- [ ] (Optional) อัพเดท Frontend ให้แสดง criteria scores

---

## 🚀 วิธีรัน Migration

### Windows (PowerShell):
```powershell
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_criteria_scores_column.sql
```

### Windows (Command Prompt):
```cmd
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_criteria_scores_column.sql
```

### pgAdmin:
1. เปิด pgAdmin
2. Connect to PostgreSQL
3. คลิกขวา `ptms_UAT` → Query Tool
4. เปิดไฟล์ `add_criteria_scores_column.sql`
5. Execute (F5)

---

## 💡 คำแนะนำ

### สำหรับ Frontend:

**ถ้าต้องการแสดง Criteria Scores:**

1. **Patient Dashboard:**
   - แสดงคะแนน 4 ด้านในรูปแบบ radar chart
   - เปรียบเทียบวิดีโอแต่ละครั้ง

2. **PT Review View:**
   - แสดงคะแนน AI เป็นข้อมูลประกอบ
   - PT ใช้เป็นแนวทางให้คะแนน

3. **Progress Tracking:**
   - แสดงกราฟพัฒนาการแต่ละด้าน
   - เปรียบเทียบ form_accuracy, smoothness, etc.

---

**🎉 ยินดีด้วย! ระบบมี Score Details ครบถ้วนแล้ว!**
