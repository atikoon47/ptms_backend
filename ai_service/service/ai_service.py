import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import numpy as np
import math
import os
from datetime import datetime

# ===========================
# 1. Initialize MediaPipe Pose Landmarker (New Task API v0.10+)
# ===========================
# Model path - download from: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'pose_landmarker_lite.task')

# Check if model exists
if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"Pose landmarker model not found at {MODEL_PATH}. "
        "Please download from: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
    )

base_options = python.BaseOptions(model_asset_path=MODEL_PATH)
options = vision.PoseLandmarkerOptions(
    base_options=base_options,
    running_mode=mp.tasks.vision.RunningMode.VIDEO,
    min_pose_detection_confidence=0.5,
    min_pose_presence_confidence=0.5,
    min_tracking_confidence=0.5
)
pose_landmarker = vision.PoseLandmarker.create_from_options(options)

# Landmark indices (33 landmarks: 0-32)
# https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
class PoseLandmarkIndex:
    """Pose landmark indices for MediaPipe 0.10+"""
    NOSE = 0
    LEFT_EYE_INNER = 1
    LEFT_EYE = 2
    LEFT_EYE_OUTER = 3
    RIGHT_EYE_INNER = 4
    RIGHT_EYE = 5
    RIGHT_EYE_OUTER = 6
    LEFT_EAR = 7
    RIGHT_EAR = 8
    MOUTH_LEFT = 9
    MOUTH_RIGHT = 10
    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12
    LEFT_ELBOW = 13
    RIGHT_ELBOW = 14
    LEFT_WRIST = 15
    RIGHT_WRIST = 16
    LEFT_PINKY = 17
    RIGHT_PINKY = 18
    LEFT_INDEX = 19
    RIGHT_INDEX = 20
    LEFT_THUMB = 21
    RIGHT_THUMB = 22
    LEFT_HIP = 23
    RIGHT_HIP = 24
    LEFT_KNEE = 25
    RIGHT_KNEE = 26
    LEFT_ANKLE = 27
    RIGHT_ANKLE = 28
    LEFT_HEEL = 29
    RIGHT_HEEL = 30
    LEFT_FOOT_INDEX = 31
    RIGHT_FOOT_INDEX = 32


# Pose connections (from original MediaPipe solutions)
POSE_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 7),
    (0, 4), (4, 5), (5, 6), (6, 8),
    (9, 10),
    (11, 12),
    (11, 13), (13, 15),
    (12, 14), (14, 16),
    (15, 17), (17, 19), (19, 21), (15, 21),
    (16, 18), (18, 20), (20, 22), (16, 22),
    (11, 23), (12, 24),
    (23, 24),
    (23, 25), (25, 27), (27, 29), (29, 31),
    (24, 26), (26, 28), (28, 30), (30, 32),
]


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
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER,
                  PoseLandmarkIndex.LEFT_ELBOW,
                  PoseLandmarkIndex.LEFT_WRIST],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER,
                  PoseLandmarkIndex.RIGHT_ELBOW,
                  PoseLandmarkIndex.RIGHT_WRIST],
    },
    "Shoulder": {
        "left":  [PoseLandmarkIndex.LEFT_ELBOW,
                  PoseLandmarkIndex.LEFT_SHOULDER,
                  PoseLandmarkIndex.LEFT_HIP],
        "right": [PoseLandmarkIndex.RIGHT_ELBOW,
                  PoseLandmarkIndex.RIGHT_SHOULDER,
                  PoseLandmarkIndex.RIGHT_HIP],
    },
    "Knee": {
        "left":  [PoseLandmarkIndex.LEFT_HIP,
                  PoseLandmarkIndex.LEFT_KNEE,
                  PoseLandmarkIndex.LEFT_ANKLE],
        "right": [PoseLandmarkIndex.RIGHT_HIP,
                  PoseLandmarkIndex.RIGHT_KNEE,
                  PoseLandmarkIndex.RIGHT_ANKLE],
    },
    "Hip": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER,
                  PoseLandmarkIndex.LEFT_HIP,
                  PoseLandmarkIndex.LEFT_KNEE],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER,
                  PoseLandmarkIndex.RIGHT_HIP,
                  PoseLandmarkIndex.RIGHT_KNEE],
    },
    "Ankle": {
        "left":  [PoseLandmarkIndex.LEFT_KNEE,
                  PoseLandmarkIndex.LEFT_ANKLE,
                  PoseLandmarkIndex.LEFT_FOOT_INDEX],
        "right": [PoseLandmarkIndex.RIGHT_KNEE,
                  PoseLandmarkIndex.RIGHT_ANKLE,
                  PoseLandmarkIndex.RIGHT_FOOT_INDEX],
    },
    "Wrist": {
        "left":  [PoseLandmarkIndex.LEFT_ELBOW,
                  PoseLandmarkIndex.LEFT_WRIST,
                  PoseLandmarkIndex.LEFT_INDEX],
        "right": [PoseLandmarkIndex.RIGHT_ELBOW,
                  PoseLandmarkIndex.RIGHT_WRIST,
                  PoseLandmarkIndex.RIGHT_INDEX],
    },
    "Neck": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER,
                  PoseLandmarkIndex.NOSE,
                  PoseLandmarkIndex.LEFT_EAR],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER,
                  PoseLandmarkIndex.NOSE,
                  PoseLandmarkIndex.RIGHT_EAR],
    },
    "Trunk": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER,
                  PoseLandmarkIndex.LEFT_HIP,
                  PoseLandmarkIndex.LEFT_KNEE],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER,
                  PoseLandmarkIndex.RIGHT_HIP,
                  PoseLandmarkIndex.RIGHT_KNEE],
    },
}


# ===========================
# 4. Custom drawing functions (replacement for deprecated solutions.drawing_utils)
# ===========================
def draw_pose_skeleton(frame, landmarks, w, h):
    """
    Draw pose skeleton on frame using custom implementation
    (replacement for deprecated mp.solutions.drawing_utils.draw_landmarks)
    """
    for start_idx, end_idx in POSE_CONNECTIONS:
        if start_idx < len(landmarks) and end_idx < len(landmarks):
            start_point = (int(landmarks[start_idx].x * w), int(landmarks[start_idx].y * h))
            end_point = (int(landmarks[end_idx].x * w), int(landmarks[end_idx].y * h))
            cv2.line(frame, start_point, end_point, (0, 255, 0), 2)
    
    # Draw all landmark points
    for landmark in landmarks:
        point = (int(landmark.x * w), int(landmark.y * h))
        cv2.circle(frame, point, 4, (0, 255, 255), -1)


def draw_angle_on_frame(frame, landmarks, lm_list, angle, color, label, w, h):
    """
    วาด 3 จุด + เส้นเชื่อม + แสดงมุมบน frame
    color: สี BGR เช่น (0,255,0)=เขียว
    label: "L" หรือ "R"
    """
    def to_pixel(landmark_idx):
        p = landmarks[landmark_idx]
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
# 5. ฟังก์ชันหลัก: วิเคราะห์วิดีโอ (New Task API v0.10+)
# ===========================
def analyze_video(video_path: str, body_part: str, display: bool = False) -> dict:
    """
    วิเคราะห์วิดีโอด้วย MediaPipe Pose (New Task API v0.10+)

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
    frame_count = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        frame_count += 1

        # Get frame timestamp in milliseconds
        timestamp_ms = int(cap.get(cv2.CAP_PROP_POS_MSEC))

        # Convert to RGB for MediaPipe
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        
        # Create MediaPipe Image object
        image_mp = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)

        # Process with pose landmarker
        results = pose_landmarker.detect_for_video(image_mp, timestamp_ms)

        if results.pose_landmarks and len(results.pose_landmarks) > 0:
            # Get landmarks as list of normalized landmarks
            lm = results.pose_landmarks[0]

            # คำนวณมุมซ้าย
            left_angle = calculate_angle(
                lm[left_lm[0]],
                lm[left_lm[1]],
                lm[left_lm[2]],
            )
            # คำนวณมุมขวา
            right_angle = calculate_angle(
                lm[right_lm[0]],
                lm[right_lm[1]],
                lm[right_lm[2]],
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
                # วาด skeleton ด้วย custom drawing function
                draw_pose_skeleton(frame, lm, w, h)
                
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
        "criteria_scores": calculate_criteria_scores(all_angles, frame_snapshots),
    }


# ===========================
# 5.5 คำนวณคะแนนรายข้อ (Criteria Scores)
# ===========================
def calculate_criteria_scores(all_angles: list, frames: list) -> dict:
    """
    คำนวณคะแนนรายข้อจากข้อมูลการเคลื่อนไหว
    
    Returns:
        {
            "form_accuracy": float (0-100),
            "smoothness": float (0-100),
            "balance": float (0-100),
            "consistency": float (0-100)
        }
    """
    if not all_angles or len(all_angles) < 2:
        return {
            "form_accuracy": 0,
            "smoothness": 0,
            "balance": 0,
            "consistency": 0,
        }
    
    # 1. Form Accuracy - ความถูกต้องของท่าทาง (เทียบกับ ROM ที่คาดหวัง)
    # สมมติว่า ROM ที่เหมาะสมคือ 80-120 องศาสำหรับส่วนใหญ่
    max_angle = max(all_angles)
    min_angle = min(all_angles)
    rom = max_angle - min_angle
    
    # ROM ที่เหมาะสม: 60-150 องศา (ให้คะแนนสูงสุดที่ 80-120)
    if 60 <= rom <= 150:
        form_accuracy = min(100, 70 + (rom - 60) * 0.6)
    else:
        form_accuracy = max(30, 100 - abs(rom - 100) * 0.8)
    
    # 2. Smoothness - ความนุ่มนวล (วัดจากความแปรปรวนของมุม)
    if len(all_angles) > 1:
        angle_changes = [abs(all_angles[i+1] - all_angles[i]) for i in range(len(all_angles)-1)]
        avg_change = sum(angle_changes) / len(angle_changes)
        # การเปลี่ยนแปลงที่นุ่มนวล: 2-15 องศาต่อเฟรม
        if 2 <= avg_change <= 15:
            smoothness = min(100, 90 - (avg_change - 2) * 2)
        else:
            smoothness = max(20, 100 - avg_change * 3)
    else:
        smoothness = 50
    
    # 3. Balance - การทรงตัว (เปรียบเทียบซ้าย-ขวา)
    if frames and len(frames) > 0:
        left_angles = [f.get('left_angle', 0) for f in frames if f.get('left_angle')]
        right_angles = [f.get('right_angle', 0) for f in frames if f.get('right_angle')]
        
        if left_angles and right_angles:
            avg_left = sum(left_angles) / len(left_angles)
            avg_right = sum(right_angles) / len(right_angles)
            # ความแตกต่างซ้าย-ขวา น้อยกว่า 10 องศา = ดี
            diff = abs(avg_left - avg_right)
            balance = max(30, 100 - diff * 4)
        else:
            balance = 70  # Default if only one side detected
    else:
        balance = 70
    
    # 4. Consistency - ความสม่ำเสมอ (วัดจาก standard deviation)
    if len(all_angles) > 2:
        mean_angle = sum(all_angles) / len(all_angles)
        variance = sum((x - mean_angle) ** 2 for x in all_angles) / len(all_angles)
        std_dev = math.sqrt(variance)
        # STD ต่ำ (< 15) = สม่ำเสมอ
        consistency = max(30, 100 - std_dev * 2.5)
    else:
        consistency = 70
    
    return {
        "form_accuracy": round(form_accuracy, 1),
        "smoothness": round(smoothness, 1),
        "balance": round(balance, 1),
        "consistency": round(consistency, 1),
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

    if ratio > 1.2:
        # เกิน 120% → ท่าผิด หรือขยับเพี้ยน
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
