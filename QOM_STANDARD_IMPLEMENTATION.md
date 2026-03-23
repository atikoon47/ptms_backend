# QOM Standard Implementation - สรุปการอัพเดท

## 📊 การวิเคราะห์: ระบบเดิม vs มาตรฐาน QOM

### ✅ **ระบบเดิมมี:**
- ROM (Range of Motion)
- AI Score (พื้นฐาน)
- Criteria Scores (form_accuracy, smoothness, balance, consistency)

### ❌ **ระบบเดิมขาด (ตามมาตรฐาน QOM):**
1. ❌ **Compensatory Movement Detection** - การตรวจจับการเคลื่อนไหวทดแทน ← **สำคัญที่สุด!**
2. ❌ **Alignment Score** - การประเมินการจัดท่าทาง
3. ❌ **QOM Score** - คะแนนคุณภาพการเคลื่อนไหวโดยรวม
4. ❌ **Isolated vs Combined Movement** - การแยกประเภทยากระดับการฟื้นฟู

---

## ✅ **ระบบใหม่มี (ครบตามมาตรฐาน QOM):**

### 1. **Compensatory Movement Detection** 🎯

**การตรวจจับการเคลื่อนไหวทดแทน (สุดยอดตัวชี้วัดตาม QOM!)**

#### ประเภทที่ตรวจจับได้:
- **Shoulder Elevation** (ไหล่ยัก) - สำหรับ Elbow/Shoulder exercises
- **Trunk Lean** (ลำตัวเอียง) - สำหรับทุกท่า
- **Hip Hike** (สะโพกยก) - สำหรับ Knee/Hip exercises

#### การให้คะแนน:
```python
{
    "detected": True/False,
    "type": "shoulder_elevation" | "trunk_lean" | "hip_hike",
    "severity": "none" | "mild" | "moderate" | "severe",
    "score": 0-100  # 100 = ไม่มีการเคลื่อนไหวทดแทนเลย
}
```

#### ความสำคัญ:
- **น้ำหนัก 30%** ใน QOM Score (สูงสุด!)
- แพทย์ใช้เป็นตัวชี้วัดหลักว่าคนไข้มีพัฒนาการจริง

---

### 2. **Alignment Score** 📐

**การประเมินการจัดท่าทาง**

#### เกณฑ์การประเมิน:
- **Shoulder Alignment** - ระดับไหล่สมดุลหรือไม่
- **Hip Alignment** - ระดับสะโพกสมดุลหรือไม่
- **Spine Alignment** - กระดูกสันหลังอยู่กึ่งกลางหรือไม่

#### ระดับคะแนน:
```python
{
    "score": 0-100,
    "alignment": "excellent" | "good" | "fair" | "poor",
    "issues": ["uneven_shoulders", "uneven_hips", "spine_misalignment"]
}
```

#### ความสำคัญ:
- **น้ำหนัก 20%** ใน QOM Score
- ช่วยป้องกันการบาดเจ็บจากการจัดท่าทางผิด

---

### 3. **QOM Score** 🏆

**คะแนนคุณภาพการเคลื่อนไหวโดยรวม**

#### การคำนวณ (Weighted Average):
```python
qom_score = (
    form_accuracy * 0.15 +        # 15%
    smoothness * 0.15 +           # 15%
    balance * 0.10 +              # 10%
    consistency * 0.10 +          # 10%
    compensatory_movement * 0.30 + # 30% ← สำคัญที่สุด!
    alignment * 0.20              # 20% ← สำคัญมาก!
)
```

#### เกณฑ์คะแนน:
- **80-100** = Excellent (คุณภาพดีเยี่ยม)
- **70-79** = Good (คุณภาพดี)
- **60-69** = Fair (พอใช้)
- **< 60** = Poor (ต้องปรับปรุง)

---

### 4. **Isolated vs Combined Movement** 🔄

**การแยกประเภทยากระดับการฟื้นฟู**

#### Phase 1: Isolated Movement (ท่าส่วนเดียว)
- **วัตถุประสงค์:** ประเมินและซ่อมแซมจุดที่พัง
- **ตัวอย่าง:** งอเข่าอย่างเดียว, ยกแขนอย่างเดียว
- **ใช้เมื่อ:** คนไข้ใหม่, หลังผ่าตัด, ฟื้นฟูระยะแรก

#### Phase 2: Combined Movement (ท่าหลายส่วนประกอบ)
- **วัตถุประสงค์:** เตรียมพร้อมกลับไปใช้ชีวิตประจำวัน
- **ตัวอย่าง:** งอเข่าพร้อมสะโพก, ก้าวเดิน
- **ใช้เมื่อ:** คนไข้แข็งแรงขึ้น, ฟื้นฟูระยะกลาง-ปลาย

---

## 🔧 การแก้ไขที่ทำ:

### 1. ✅ **เพิ่มฟังก์ชันใน AI Service**

**ไฟล์:** `ai_service/service/ai_service_qom.py` (ใหม่)

#### ฟังก์ชันใหม่:
```python
# 1. Detect Compensatory Movement
detect_compensatory_movement(landmarks, body_part)

# 2. Calculate Alignment Score
calculate_alignment_score(landmarks, body_part)

# 3. Updated Criteria Scores (รวม QOM metrics)
calculate_criteria_scores(all_angles, frames, compensation_scores, alignment_scores)
```

---

### 2. ✅ **อัพเดท Database Schema**

**Migration Script:** `add_qom_columns.sql`

```sql
-- เพิ่ม column สำหรับ QOM Score
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS qom_score NUMERIC(5,2);

-- เพิ่ม column สำหรับ Compensatory Movement
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS compensatory_movement JSONB;

-- เพิ่ม column สำหรับ Alignment
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS alignment JSONB;

-- เพิ่ม column สำหรับ Movement Type
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS movement_type VARCHAR(20);  -- 'isolated' หรือ 'combined'
```

---

### 3. ✅ **อัพเดท Backend Entity**

**ไฟล์:** `src/patient_video/entities/patient_video.entity.ts`

```typescript
@Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
qom_score: number;  // Overall QOM Score (0-100)

@Column({ type: 'jsonb', nullable: true })
compensatory_movement: JSON;  // { detected, type, severity, score }

@Column({ type: 'jsonb', nullable: true })
alignment: JSON;  // { score, alignment, issues }

@Column({ length: 20, nullable: true })
movement_type: string;  // 'isolated' | 'combined'
```

---

### 4. ✅ **อัพเดท Backend Service**

**ไฟล์:** `src/patient_video/patient_video.service.ts`

```typescript
// Save QOM Score และ metrics
await this.patientVideoRepository.update(patientVideo.id, {
  ai_score: aiResult.data.ai_score,
  qom_score: aiResult.data.criteria_scores?.qom_score,
  angle_landmark: aiResult.data.angle_landmark,
  criteria_scores: aiResult.data.criteria_scores,
  compensatory_movement: aiResult.data.compensation_events,
  alignment: aiResult.data.criteria_scores?.alignment,
  analyzed_at: aiResult.data.analyzed_at,
});
```

---

## 📋 ขั้นตอนการติดตั้ง:

### ขั้นตอนที่ 1: Migration Database

```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_qom_columns.sql
```

### ขั้นตอนที่ 2: ใช้ AI Service เวอร์ชันใหม่

**วิธีที่ 1: แทนที่ไฟล์เดิม (แนะนำ)**
```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms\ai_service\service"
copy ai_service.py ai_service.py.backup
copy ai_service_qom.py ai_service.py
```

**วิธีที่ 2: ใช้ชื่อไฟล์ใหม่**
- แก้ไข `main.py` ให้ import จาก `ai_service_qom`

### ขั้นตอนที่ 3: อัพเดท Backend Entity

```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
npm run start:dev
```

### ขั้นตอนที่ 4: ทดสอบ

1. Upload วิดีโอ
2. ตรวจสอบ log:
```
[FastAPI] analyze_video result: {
  "criteria_scores": {
    "qom_score": 85.5,
    "compensatory_movement": 92.0,
    "alignment": 88.5,
    ...
  },
  "compensation_events": [...]
}
```

---

## 🎯 ตัวอย่างการแสดงผลใน Frontend:

### 1. **Patient Dashboard - QOM Score Card**

```typescript
<Card>
  <CardContent>
    <h3>Quality of Movement Score</h3>
    <div className="qom-score-display">
      <div className="score-circle">
        <span className="score">{video.qom_score}</span>
        <span className="label">QOM Score</span>
      </div>
      
      <div className="score-breakdown">
        <ScoreBar 
          label="Compensatory Movement" 
          value={video.criteria_scores.compensatory_movement}
          color="red"  # สำคัญที่สุด
        />
        <ScoreBar 
          label="Alignment" 
          value={video.criteria_scores.alignment}
          color="orange"
        />
        <ScoreBar 
          label="Form Accuracy" 
          value={video.criteria_scores.form_accuracy}
          color="blue"
        />
        <ScoreBar 
          label="Smoothness" 
          value={video.criteria_scores.smoothness}
          color="green"
        />
      </div>
      
      {video.compensatory_movement?.length > 0 && (
        <div className="compensation-warning">
          <AlertTriangle />
          <p>Found compensatory movements:</p>
          <ul>
            {video.compensatory_movement.map((event, i) => (
              <li>{event.type} - {event.severity}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  </CardContent>
</Card>
```

---

### 2. **PT Review View - QOM Analysis**

```typescript
<div className="qom-analysis">
  <h3>QOM Analysis</h3>
  
  <div className="qom-score">
    <h4>Overall QOM Score: {video.qom_score}/100</h4>
    <Badge 
      variant={video.qom_score >= 80 ? 'success' : 
                video.qom_score >= 70 ? 'warning' : 'danger'}
    >
      {video.qom_score >= 80 ? 'Excellent' : 
       video.qom_score >= 70 ? 'Good' : 
       video.qom_score >= 60 ? 'Fair' : 'Poor'}
    </Badge>
  </div>
  
  <div className="compensation-detection">
    <h4>Compensatory Movements Detected:</h4>
    {video.compensatory_movement?.length > 0 ? (
      <ul>
        {video.compensatory_movement.map((event, i) => (
          <li className={`severity-${event.severity}`}>
            {event.type} at frame {event.frame}
          </li>
        ))}
      </ul>
    ) : (
      <p className="no-compensation">✅ No compensatory movements detected!</p>
    )}
  </div>
  
  <div className="alignment-assessment">
    <h4>Alignment Assessment:</h4>
    <p>Score: {video.criteria_scores.alignment}/100</p>
    <p>Rating: {video.criteria_scores.alignment.toUpperCase()}</p>
    {video.criteria_scores.issues?.length > 0 && (
      <ul>
        {video.criteria_scores.issues.map((issue, i) => (
          <li>{issue}</li>
        ))}
      </ul>
    )}
  </div>
</div>
```

---

### 3. **Progress Page - QOM Trend**

```typescript
<LineChart data={qomHistory}>
  <Line 
    dataKey="qom_score" 
    stroke="#8884d8" 
    name="QOM Score" 
  />
  <Line 
    dataKey="compensatory_movement" 
    stroke="#82ca9d" 
    name="Compensatory Movement Score" 
  />
  <Line 
    dataKey="alignment" 
    stroke="#ffc658" 
    name="Alignment Score" 
  />
</LineChart>

<p className="trend-analysis">
  QOM Score trend: {qomTrend >= 0 ? '↗️' : '↘️'} 
  {Math.abs(qomTrend)}% in last 30 days
</p>
```

---

## 📊 เปรียบเทียบ Before vs After:

| Feature | ระบบเดิม | ระบบใหม่ (QOM Standard) |
|---------|----------|-------------------------|
| **ROM** | ✅ | ✅ |
| **AI Score** | ✅ | ✅ |
| **Form Accuracy** | ✅ | ✅ |
| **Smoothness** | ✅ | ✅ |
| **Balance** | ✅ | ✅ |
| **Consistency** | ✅ | ✅ |
| **Compensatory Movement** | ❌ | ✅ (30% weight) |
| **Alignment** | ❌ | ✅ (20% weight) |
| **QOM Score** | ❌ | ✅ (Overall) |
| **Movement Type** | ❌ | ✅ (Isolated/Combined) |

---

## 🎯 ประโยชน์ที่ได้:

### สำหรับคนไข้:
1. ✅ รู้จุดที่ต้องปรับปรุง (compensatory movements)
2. ✅ เห็นพัฒนาการที่ชัดเจน (QOM trend)
3. ✅ มีแรงจูงใจในการฝึก (QOM score improvement)

### สำหรับแพทย์:
1. ✅ ข้อมูลครบถ้วนตามมาตรฐาน QOM
2. ✅ ตัดสินใจได้แม่นยำขึ้น
3. ✅ ติดตามพัฒนาการคนไข้ได้ละเอียดขึ้น

### สำหรับ PT:
1. ✅ ตรวจวิดีโอได้รวดเร็วขึ้น
2. ✅ มีข้อมูลประกอบให้คะแนน
3. ✅ ให้ feedback คนไข้ได้เฉพาะทางขึ้น

---

## 📚 อ้างอิงมาตรฐาน QOM:

1. **ReBRAIN Physio** - การตรวจประเมินคุณภาพการเคลื่อนไหว
   - https://www.rebrain-physio.com/การตรวจประเมินคุณภาพ-กา/

2. **Mahidol PT** - เตรียมพร้อมก่อนเดิน ในผู้ป่วยโรคหลอดเลือดสมอง
   - https://pt.mahidol.ac.th/ptcenter/knowledge-article/

3. **Medical Literature:**
   - Compensatory Movement Detection in Stroke Rehabilitation
   - Quality of Movement Assessment in Physical Therapy

---

## ✅ Checklist การอัพเดท:

- [ ] รัน migration script (`add_qom_columns.sql`)
- [ ] อัพเดท AI Service (ใช้ `ai_service_qom.py`)
- [ ] อัพเดท Backend Entity
- [ ] อัพเดท Backend Service
- [ ] Restart Backend
- [ ] ทดสอบ upload วิดีโอ
- [ ] ตรวจสอบ database มี qom_score, compensatory_movement, alignment
- [ ] (Optional) อัพเดท Frontend ให้แสดง QOM metrics

---

## 🚀 วิธีรัน Migration:

```bash
cd "c:\Users\COMPUTER\Documents\Tools Project For Team\ptms"
psql -U postgres -d ptms_UAT -f add_qom_columns.sql
```

---

## 💡 คำแนะนำเพิ่มเติม:

### สำหรับ Frontend Development:

1. **สร้าง QOM Score Component:**
```typescript
<QomScoreCard 
  qomScore={85.5}
  compensatoryMovement={92.0}
  alignment={88.5}
  showBreakdown={true}
/>
```

2. **เพิ่ม QOM Trend Chart:**
```typescript
<QomTrendChart 
  data={qomHistory}
  period="30d"
  showCompensation={true}
  showAlignment={true}
/>
```

3. **แสดง Compensation Warnings:**
```typescript
<CompensationWarning 
  events={compensationEvents}
  severity="moderate"
/>
```

---

**🎉 ยินดีด้วย! ระบบจะครบถ้วนตามมาตรฐาน QOM แล้ว!**
