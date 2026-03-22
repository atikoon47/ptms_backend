-- ============================================================
-- PTMS UAT Seed Data
-- วัตถุประสงค์: เตรียมข้อมูลท่าบริหารตั้งต้น + แผนการรักษา
-- สำหรับทดสอบ Flow ครบ: PT จ่ายงาน → Patient เห็นท่า → อัปโหลดวิดีโอ
-- ============================================================

-- 1. ตรวจสอบว่า pt profile ของ dr_somchai มีอยู่แล้ว (ถ้าไม่มีให้สร้าง)
-- dr_somchai ควรมี user_id อยู่แล้วจาก auth/register
-- เช็ค user_id ของ dr_somchai ก่อน:  SELECT id FROM "user" WHERE username = 'dr_somchai';
-- สมมุติว่า user_id = 2 (ปรับตามจริง)

-- 2. เพิ่มคลังท่าบริหารมาตรฐาน (pt_video) สำหรับให้หมอจ่ายงาน
INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date)
SELECT pt.id, 'ยืดกล้ามเนื้อต้นขา (Quadriceps Stretch)', '/videos/squat.mp4', 'Knee', '{"target_rom": 120}', NOW()
FROM pt WHERE EXISTS (SELECT 1 FROM pt LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM pt_video WHERE title = 'ยืดกล้ามเนื้อต้นขา (Quadriceps Stretch)')
LIMIT 1;

INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date)
SELECT pt.id, 'งอเหยียดข้อเข่า (Knee Flexion-Extension)', '/videos/squat.mp4', 'Knee', '{"target_rom": 130}', NOW()
FROM pt WHERE EXISTS (SELECT 1 FROM pt LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM pt_video WHERE title = 'งอเหยียดข้อเข่า (Knee Flexion-Extension)')
LIMIT 1;

INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date)
SELECT pt.id, 'ยกแขนข้างข้าง (Shoulder Abduction)', '/videos/pushup.mp4', 'Shoulder', '{"target_rom": 160}', NOW()
FROM pt WHERE EXISTS (SELECT 1 FROM pt LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM pt_video WHERE title = 'ยกแขนข้างข้าง (Shoulder Abduction)')
LIMIT 1;

INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date)
SELECT pt.id, 'หมุนคอซ้าย-ขวา (Neck Rotation)', 'demo/neck_rotation.mp4', 'Neck', '{"target_rom": 70}', NOW()
FROM pt WHERE EXISTS (SELECT 1 FROM pt LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM pt_video WHERE title = 'หมุนคอซ้าย-ขวา (Neck Rotation)')
LIMIT 1;

INSERT INTO pt_video (pt_id, title, video_url, body_part, target_angle, upload_date)
SELECT pt.id, 'ยืนขาเดียว (Single Leg Stand)', 'demo/single_leg.mp4', 'Hip', '{"target_rom": 90}', NOW()
FROM pt WHERE EXISTS (SELECT 1 FROM pt LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM pt_video WHERE title = 'ยืนขาเดียว (Single Leg Stand)')
LIMIT 1;

-- 3. สร้าง Treatment Plan ให้ patient_bob (ถ้ายังไม่มี)
INSERT INTO planing (pt_id, patient_id, plan_name, objective, start_date, status)
SELECT pt.id, p.id, 'แผนฟื้นฟูข้อเข่าและไหล่', 'เพิ่ม ROM ข้อเข่าและไหล่ให้เป็นปกติ', NOW(), 'ACTIVE'
FROM pt, patient p
WHERE p.user_id = (SELECT id FROM "user" WHERE username = 'patient_bob')
AND NOT EXISTS (SELECT 1 FROM planing WHERE patient_id = p.id AND plan_name = 'แผนฟื้นฟูข้อเข่าและไหล่')
LIMIT 1;

-- 4. เพิ่มรายการท่าบริหารเข้าแผน (plan_item)
-- ท่าที่ 1: ยืดต้นขา
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets)
SELECT pl.id, pv.id, 'Knee', 10, 3
FROM planing pl, pt_video pv
WHERE pl.plan_name = 'แผนฟื้นฟูข้อเข่าและไหล่'
AND pv.title = 'ยืดกล้ามเนื้อต้นขา (Quadriceps Stretch)'
AND NOT EXISTS (
  SELECT 1 FROM plan_item pi WHERE pi.planing_id = pl.id AND pi.pt_video_id = pv.id
)
LIMIT 1;

-- ท่าที่ 2: งอเหยียดข้อเข่า
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets)
SELECT pl.id, pv.id, 'Knee', 15, 3
FROM planing pl, pt_video pv
WHERE pl.plan_name = 'แผนฟื้นฟูข้อเข่าและไหล่'
AND pv.title = 'งอเหยียดข้อเข่า (Knee Flexion-Extension)'
AND NOT EXISTS (
  SELECT 1 FROM plan_item pi WHERE pi.planing_id = pl.id AND pi.pt_video_id = pv.id
)
LIMIT 1;

-- ท่าที่ 3: ยกแขนข้างข้าง
INSERT INTO plan_item (planing_id, pt_video_id, body_part, reps, sets)
SELECT pl.id, pv.id, 'Shoulder', 12, 2
FROM planing pl, pt_video pv
WHERE pl.plan_name = 'แผนฟื้นฟูข้อเข่าและไหล่'
AND pv.title = 'ยกแขนข้างข้าง (Shoulder Abduction)'
AND NOT EXISTS (
  SELECT 1 FROM plan_item pi WHERE pi.planing_id = pl.id AND pi.pt_video_id = pv.id
)
LIMIT 1;

-- ============================================================
-- เสร็จ! ตอนนี้:
-- ✅ dr_somchai มีคลังท่ามาตรฐาน 5 ท่า
-- ✅ patient_bob มีแผนการรักษา 1 แผน พร้อมท่าบริหาร 3 ท่า
-- ✅ patient_bob สามารถเข้าหน้า /patient/exercises แล้วเห็นท่าบริหารได้ทันที
-- ============================================================
