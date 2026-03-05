import cv2
import mediapipe as mp
import numpy as np
import math
import os
from datetime import datetime

# ===========================
# 1. Initialize MediaPipe
# ===========================
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils
mp_drawing_styles = mp.solutions.drawing_styles


# ===========================
# 2. คำนวณมุม 3 จุด
# ===========================
def calculate_angle(a, b, c):
    """
    คำนวณมุมระหว่าง 3 จุด (a, b, c)
    b = จุดกลาง (ข้อต่อที่วัดมุม)
    รับ landmark object จาก MediaPipe (.x, .y)
    คืนค่า: มุมเป็นองศา (0-180)
    """
    radians = math.atan2(c.y - b.y, c.x - b.x) - math.atan2(a.y - b.y, a.x - b.x)
    angle = abs(radians * 180.0 / math.pi)

    if angle > 180.0:
        angle = 360 - angle

    return round(angle, 2)


# ===========================
# 3. Landmark mapping ครบ 8 body parts
# ===========================
# แต่ละ body part มี left + right
# แต่ละข้างมี 3 จุด: [จุด A, จุดกลาง(ข้อต่อ), จุด C]
BODY_PART_LANDMARKS = {
    "Elbow": {
        "left":  [mp_pose.PoseLandmark.LEFT_SHOULDER,
                  mp_pose.PoseLandmark.LEFT_ELBOW,
                  mp_pose.PoseLandmark.LEFT_WRIST],
        "right": [mp_pose.PoseLandmark.RIGHT_SHOULDER,
                  mp_pose.PoseLandmark.RIGHT_ELBOW,
                  mp_pose.PoseLandmark.RIGHT_WRIST],
    },
    "Shoulder": {
        "left":  [mp_pose.PoseLandmark.LEFT_ELBOW,
                  mp_pose.PoseLandmark.LEFT_SHOULDER,
                  mp_pose.PoseLandmark.LEFT_HIP],
        "right": [mp_pose.PoseLandmark.RIGHT_ELBOW,
                  mp_pose.PoseLandmark.RIGHT_SHOULDER,
                  mp_pose.PoseLandmark.RIGHT_HIP],
    },
    "Knee": {
        "left":  [mp_pose.PoseLandmark.LEFT_HIP,
                  mp_pose.PoseLandmark.LEFT_KNEE,
                  mp_pose.PoseLandmark.LEFT_ANKLE],
        "right": [mp_pose.PoseLandmark.RIGHT_HIP,
                  mp_pose.PoseLandmark.RIGHT_KNEE,
                  mp_pose.PoseLandmark.RIGHT_ANKLE],
    },
    "Hip": {
        "left":  [mp_pose.PoseLandmark.LEFT_SHOULDER,
                  mp_pose.PoseLandmark.LEFT_HIP,
                  mp_pose.PoseLandmark.LEFT_KNEE],
        "right": [mp_pose.PoseLandmark.RIGHT_SHOULDER,
                  mp_pose.PoseLandmark.RIGHT_HIP,
                  mp_pose.PoseLandmark.RIGHT_KNEE],
    },
    "Ankle": {
        "left":  [mp_pose.PoseLandmark.LEFT_KNEE,
                  mp_pose.PoseLandmark.LEFT_ANKLE,
                  mp_pose.PoseLandmark.LEFT_FOOT_INDEX],
        "right": [mp_pose.PoseLandmark.RIGHT_KNEE,
                  mp_pose.PoseLandmark.RIGHT_ANKLE,
                  mp_pose.PoseLandmark.RIGHT_FOOT_INDEX],
    },
    "Wrist": {
        "left":  [mp_pose.PoseLandmark.LEFT_ELBOW,
                  mp_pose.PoseLandmark.LEFT_WRIST,
                  mp_pose.PoseLandmark.LEFT_INDEX],
        "right": [mp_pose.PoseLandmark.RIGHT_ELBOW,
                  mp_pose.PoseLandmark.RIGHT_WRIST,
                  mp_pose.PoseLandmark.RIGHT_INDEX],
    },
    "Neck": {
        "left":  [mp_pose.PoseLandmark.LEFT_SHOULDER,
                  mp_pose.PoseLandmark.NOSE,
                  mp_pose.PoseLandmark.LEFT_EAR],
        "right": [mp_pose.PoseLandmark.RIGHT_SHOULDER,
                  mp_pose.PoseLandmark.NOSE,
                  mp_pose.PoseLandmark.RIGHT_EAR],
    },
    "Trunk": {
        "left":  [mp_pose.PoseLandmark.LEFT_SHOULDER,
                  mp_pose.PoseLandmark.LEFT_HIP,
                  mp_pose.PoseLandmark.LEFT_KNEE],
        "right": [mp_pose.PoseLandmark.RIGHT_SHOULDER,
                  mp_pose.PoseLandmark.RIGHT_HIP,
                  mp_pose.PoseLandmark.RIGHT_KNEE],
    },
}


# ===========================
# 4. วาดมุมบน frame (สำหรับ display mode)
# ===========================
def draw_angle_on_frame(frame, landmarks, lm_list, angle, color, label, w, h):
    """
    วาด 3 จุด + เส้นเชื่อม + แสดงมุมบน frame
    color: สี BGR เช่น (0,255,0)=เขียว
    label: "L" หรือ "R"
    """
    def to_pixel(landmark_enum):
        p = landmarks[landmark_enum.value]
        return (int(p.x * w), int(p.y * h))

    pt_a = to_pixel(lm_list[0])
    pt_b = to_pixel(lm_list[1])   # จุดกลาง (มุม)
    pt_c = to_pixel(lm_list[2])

    # เส้นเชื่อม
    cv2.line(frame, pt_a, pt_b, color, 3)
    cv2.line(frame, pt_b, pt_c, color, 3)

    # จุด
    cv2.circle(frame, pt_a, 8, color, -1)
    cv2.circle(frame, pt_b, 10, (0, 0, 255), -1)  # จุดกลาง = แดง
    cv2.circle(frame, pt_c, 8, color, -1)

    # แสดงมุม
    cv2.putText(frame, f"{label}: {angle:.1f}",
                (pt_b[0] + 15, pt_b[1] - 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)


# ===========================
# 5. ฟังก์ชันหลัก: วิเคราะห์วิดีโอ
# ===========================
def analyze_video(video_path: str, body_part: str, display: bool = False) -> dict:
    """
    วิเคราะห์วิดีโอด้วย MediaPipe Pose

    Parameters:
        video_path: path ไปยังไฟล์วิดีโอ
        body_part:  "Elbow", "Knee", "Shoulder", etc.
        display:    True = เปิดหน้าต่างแสดง landmark (กด q ปิด)

    Returns:
        {
            "ai_score": float (0-100),
            "angle_landmark": { body_part, max_angle, min_angle, rom, frames },
            "analyzed_at": ISO string
        }
    """

    # --- 5.1 เปิดวิดีโอ ---
    cap = cv2.VideoCapture(video_path)
    # --- 5.2 ตรวจ body_part ---
    landmarks_map = BODY_PART_LANDMARKS.get(body_part)
    if landmarks_map is None:
        cap.release()
        return {
            "ai_score": None,
            "angle_landmark": None,
            "analyzed_at": datetime.utcnow().isoformat(),
            "error": f"Unsupported body_part: {body_part}"
        }

    left_lm = landmarks_map["left"]
    right_lm = landmarks_map["right"]

    # --- 5.3 เตรียมเก็บข้อมูล ---
    all_angles = []         # มุมเฉลี่ยทุก frame
    left_angles = []        # มุมซ้ายทุก frame
    right_angles = []       # มุมขวาทุก frame
    frame_snapshots = []    # snapshot ทุก 10 frame

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    # --- 5.4 วน frame ---
    with mp_pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    ) as pose:
        frame_count = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            frame_count += 1

            image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            image_rgb.flags.writeable = False
            results = pose.process(image_rgb)
            image_rgb.flags.writeable = True

            if results.pose_landmarks:
                lm = results.pose_landmarks.landmark

                # คำนวณมุมซ้าย
                left_angle = calculate_angle(
                    lm[left_lm[0].value],
                    lm[left_lm[1].value],
                    lm[left_lm[2].value],
                )
                # คำนวณมุมขวา
                right_angle = calculate_angle(
                    lm[right_lm[0].value],
                    lm[right_lm[1].value],
                    lm[right_lm[2].value],
                )
                avg_angle = round((left_angle + right_angle) / 2, 2)

                all_angles.append(avg_angle)
                left_angles.append(left_angle)
                right_angles.append(right_angle)

                # snapshot ทุก 10 frame
                if frame_count % 10 == 0:
                    frame_snapshots.append({
                        "frame": frame_count,
                        "left_angle": left_angle,
                        "right_angle": right_angle,
                        "avg_angle": avg_angle,
                    })

                # --- Display Mode ---
                if display:
                    # วาด skeleton
                    mp_drawing.draw_landmarks(
                        frame,
                        results.pose_landmarks,
                        mp_pose.POSE_CONNECTIONS,
                        mp_drawing_styles.get_default_pose_landmarks_style(),
                    )
                    # วาดมุมซ้าย (สีเหลือง)
                    draw_angle_on_frame(frame, lm, left_lm, left_angle,
                                        (0, 255, 255), "L", w, h)
                    # วาดมุมขวา (สีเหลือง)
                    draw_angle_on_frame(frame, lm, right_lm, right_angle,
                                        (0, 255, 255), "R", w, h)

                    # Info bar
                    cv2.rectangle(frame, (0, 0), (w, 60), (0, 0, 0), -1)
                    cv2.putText(frame,
                                f"{body_part} | L:{left_angle:.1f} R:{right_angle:.1f} AVG:{avg_angle:.1f}",
                                (10, 40),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)

            if display:
                # Resize ถ้าวิดีโอใหญ่เกินไป (เช่น คลิปแนวตั้ง 4K)
                max_display_h = 1280
                if frame.shape[0] > max_display_h:
                    scale = max_display_h / frame.shape[0]
                    display_frame = cv2.resize(frame, None, fx=scale, fy=scale)
                else:
                    display_frame = frame
                cv2.imshow(f"PTMS - {body_part}", display_frame)
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    break

    cap.release()
    if display:
        cv2.destroyAllWindows()

    # --- 5.5 คำนวณผล ---
    if not all_angles:
        return {
            "ai_score": None,
            "angle_landmark": None,
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    max_angle = round(max(all_angles), 2)
    min_angle = round(min(all_angles), 2)
    rom = round(max_angle - min_angle, 2)

    if rom < 10:
        return {
            "rom": rom,
            "ai_score": None,
            "warning": "ROM ต่ำมาก — อาจเลือก body_part ไม่ตรงกับท่าในคลิป",
            "analyzed_at": datetime.utcnow().isoformat(),
        }
    return {
        "rom": rom,
        "angle_landmark": {
            "body_part": body_part,
            "max_angle": max_angle,
            "min_angle": min_angle,
            "rom": rom,
            "total_frames_analyzed": len(all_angles),
            "frames": frame_snapshots,
        },
        "analyzed_at": datetime.utcnow().isoformat(),
    }


# ===========================
# 6. คำนวณ ai_score (เทียบ PT vs Patient)
# ===========================
def calculate_ai_score(patient_rom: float, target_rom: float) -> dict:
    """
    เปรียบเทียบ ROM ของคนไข้กับ ROM ของคลิป PT

    Parameters:
        patient_rom: ROM จากวิดีโอคนไข้
        target_rom:  ROM จากคลิป PT (target_angle)

    Returns:
        { "ai_score": float, "warning": str or None }
    """
    if target_rom <= 0:
        return {"ai_score": None, "warning": "target_rom invalid"}

    ratio = patient_rom / target_rom

    if ratio > 110:
        # เกิน 110% → ท่าผิด หรือขยับเพี้ยน
        return {
            "ai_score": None,
            "warning": "ROM exceeds target by >20% - possible incorrect form"
        }
    elif ratio > 1.0:
        # เกินนิดหน่อย → cap ที่ 100
        return {"ai_score": 100.0, "warning": None}
    else:
        # ปกติ
        return {
            "ai_score": round(ratio * 100, 1),
            "warning": None
        }
