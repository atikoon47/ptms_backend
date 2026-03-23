import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import numpy as np
import math
import os
from datetime import datetime
from typing import Optional, Tuple, List, Dict

# ===========================
# 1. Initialize MediaPipe Pose Landmarker (NEW: Create per analysis)
# ===========================
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'pose_landmarker_lite.task')

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"Pose landmarker model not found at {MODEL_PATH}. "
        "Please download from: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
    )

def create_pose_landmarker():
    """Create a new pose landmarker instance for each analysis"""
    base_options = python.BaseOptions(model_asset_path=MODEL_PATH)
    options = vision.PoseLandmarkerOptions(
        base_options=base_options,
        running_mode=mp.tasks.vision.RunningMode.VIDEO,
        min_pose_detection_confidence=0.5,
        min_pose_presence_confidence=0.5,
        min_tracking_confidence=0.5
    )
    return vision.PoseLandmarker.create_from_options(options)


# ===========================
# 2. Pose Landmark Indices
# ===========================
class PoseLandmarkIndex:
    NOSE = 0
    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12
    LEFT_ELBOW = 13
    RIGHT_ELBOW = 14
    LEFT_WRIST = 15
    RIGHT_WRIST = 16
    LEFT_HIP = 23
    RIGHT_HIP = 24
    LEFT_KNEE = 25
    RIGHT_KNEE = 26
    LEFT_ANKLE = 27
    RIGHT_ANKLE = 28


# ===========================
# 3. Calculate Angle
# ===========================
def calculate_angle(a, b, c) -> float:
    radians = math.atan2(c.y - b.y, c.x - b.x) - math.atan2(a.y - b.y, a.x - b.x)
    angle = abs(radians * 180.0 / math.pi)
    if angle > 180.0:
        angle = 360 - angle
    return round(angle, 2)


# ===========================
# 4. Body Part Landmarks
# ===========================
BODY_PART_LANDMARKS = {
    "Elbow": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_WRIST],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_WRIST],
    },
    "Shoulder": {
        "left":  [PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP],
        "right": [PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP],
    },
    "Knee": {
        "left":  [PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.LEFT_ANKLE],
        "right": [PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE, PoseLandmarkIndex.RIGHT_ANKLE],
    },
    "Hip": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE],
    },
}


# ===========================
# 5. Detect Compensatory Movement
# ===========================
def detect_compensatory_movement(landmarks, body_part: str) -> Dict:
    if len(landmarks) < 33:
        return {"detected": False, "type": "none", "severity": "none", "score": 100}
    
    compensation_detected = []
    
    # Shoulder Elevation
    if body_part in ["Elbow", "Shoulder"]:
        left_shoulder_y = landmarks[PoseLandmarkIndex.LEFT_SHOULDER].y
        right_shoulder_y = landmarks[PoseLandmarkIndex.RIGHT_SHOULDER].y
        nose_y = landmarks[PoseLandmarkIndex.NOSE].y
        
        shoulder_diff = abs(left_shoulder_y - right_shoulder_y)
        if left_shoulder_y < nose_y - 0.1 or right_shoulder_y < nose_y - 0.1:
            compensation_detected.append({
                "type": "shoulder_elevation",
                "severity": "mild" if shoulder_diff < 0.05 else "moderate" if shoulder_diff < 0.1 else "severe"
            })
    
    # Trunk Lean
    left_hip_x = landmarks[PoseLandmarkIndex.LEFT_HIP].x
    right_hip_x = landmarks[PoseLandmarkIndex.RIGHT_HIP].x
    left_shoulder_x = landmarks[PoseLandmarkIndex.LEFT_SHOULDER].x
    right_shoulder_x = landmarks[PoseLandmarkIndex.RIGHT_SHOULDER].x
    
    hip_slope = abs(left_hip_x - right_hip_x)
    shoulder_slope = abs(left_shoulder_x - right_shoulder_x)
    trunk_lean = abs(hip_slope - shoulder_slope)
    
    if trunk_lean > 0.15:
        compensation_detected.append({
            "type": "trunk_lean",
            "severity": "mild" if trunk_lean < 0.2 else "moderate" if trunk_lean < 0.3 else "severe"
        })
    
    # Hip Hike
    if body_part in ["Knee", "Hip"]:
        left_hip_y = landmarks[PoseLandmarkIndex.LEFT_HIP].y
        right_hip_y = landmarks[PoseLandmarkIndex.RIGHT_HIP].y
        hip_hike = abs(left_hip_y - right_hip_y)
        
        if hip_hike > 0.08:
            compensation_detected.append({
                "type": "hip_hike",
                "severity": "mild" if hip_hike < 0.12 else "moderate" if hip_hike < 0.18 else "severe"
            })
    
    if not compensation_detected:
        return {"detected": False, "type": "none", "severity": "none", "score": 100}
    
    severity_penalty = {"none": 0, "mild": 15, "moderate": 30, "severe": 50}
    total_penalty = sum(severity_penalty[c["severity"]] for c in compensation_detected)
    score = max(0, 100 - total_penalty)
    
    return {
        "detected": True,
        "type": compensation_detected[0]["type"],
        "severity": compensation_detected[0]["severity"],
        "score": round(score, 1),
        "all_compensations": compensation_detected
    }


# ===========================
# 6. Calculate Alignment Score
# ===========================
def calculate_alignment_score(landmarks, body_part: str) -> Dict:
    if len(landmarks) < 33:
        return {"score": 0, "alignment": "poor", "issues": ["landmarks_not_detected"]}
    
    issues = []
    score = 100
    
    if body_part in ["Elbow", "Shoulder"]:
        left_shoulder = landmarks[PoseLandmarkIndex.LEFT_SHOULDER]
        right_shoulder = landmarks[PoseLandmarkIndex.RIGHT_SHOULDER]
        shoulder_level = abs(left_shoulder.y - right_shoulder.y)
        if shoulder_level > 0.05:
            issues.append("uneven_shoulders")
            score -= 15
    
    if body_part in ["Knee", "Hip"]:
        left_hip = landmarks[PoseLandmarkIndex.LEFT_HIP]
        right_hip = landmarks[PoseLandmarkIndex.RIGHT_HIP]
        hip_level = abs(left_hip.y - right_hip.y)
        if hip_level > 0.05:
            issues.append("uneven_hips")
            score -= 15
    
    nose = landmarks[PoseLandmarkIndex.NOSE]
    left_hip = landmarks[PoseLandmarkIndex.LEFT_HIP]
    right_hip = landmarks[PoseLandmarkIndex.RIGHT_HIP]
    hip_center_x = (left_hip.x + right_hip.x) / 2
    spine_alignment = abs(nose.x - hip_center_x)
    if spine_alignment > 0.1:
        issues.append("spine_misalignment")
        score -= 20
    
    if score >= 85:
        alignment = "excellent"
    elif score >= 70:
        alignment = "good"
    elif score >= 50:
        alignment = "fair"
    else:
        alignment = "poor"
    
    return {
        "score": max(0, round(score, 1)),
        "alignment": alignment,
        "issues": issues
    }


# ===========================
# 7. Calculate Criteria Scores
# ===========================
def calculate_criteria_scores(all_angles: list, frames: list, compensation_scores: list, alignment_scores: list) -> dict:
    if not all_angles or len(all_angles) < 2:
        return {
            "form_accuracy": 0, "smoothness": 0, "balance": 0, "consistency": 0,
            "compensatory_movement": 0, "alignment": 0, "qom_score": 0
        }

    # 1. Form Accuracy
    max_angle = max(all_angles)
    min_angle = min(all_angles)
    rom = max_angle - min_angle
    if 60 <= rom <= 150:
        form_accuracy = min(100, 70 + (rom - 60) * 0.6)
    else:
        form_accuracy = max(30, 100 - abs(rom - 100) * 0.8)

    # 2. Smoothness
    if len(all_angles) > 1:
        angle_changes = [abs(all_angles[i+1] - all_angles[i]) for i in range(len(all_angles)-1)]
        avg_change = sum(angle_changes) / len(angle_changes)
        if 2 <= avg_change <= 15:
            smoothness = min(100, 90 - (avg_change - 2) * 2)
        else:
            smoothness = max(20, 100 - avg_change * 3)
    else:
        smoothness = 50

    # 3. Balance
    if frames and len(frames) > 0:
        left_angles = [f.get('left_angle', 0) for f in frames if f.get('left_angle')]
        right_angles = [f.get('right_angle', 0) for f in frames if f.get('right_angle')]
        if left_angles and right_angles:
            avg_left = sum(left_angles) / len(left_angles)
            avg_right = sum(right_angles) / len(right_angles)
            diff = abs(avg_left - avg_right)
            balance = max(30, 100 - diff * 4)
        else:
            balance = 70
    else:
        balance = 70

    # 4. Consistency
    if len(all_angles) > 2:
        mean_angle = sum(all_angles) / len(all_angles)
        variance = sum((x - mean_angle) ** 2 for x in all_angles) / len(all_angles)
        std_dev = math.sqrt(variance)
        consistency = max(30, 100 - std_dev * 2.5)
    else:
        consistency = 70

    # 5. Compensatory Movement (list of integers)
    if compensation_scores and len(compensation_scores) > 0:
        compensatory_movement = sum(compensation_scores) / len(compensation_scores)
    else:
        compensatory_movement = 100

    # 6. Alignment (list of integers)
    if alignment_scores and len(alignment_scores) > 0:
        alignment = sum(alignment_scores) / len(alignment_scores)
    else:
        alignment = 100

    # 7. QOM Score (Weighted Average)
    qom_score = (
        form_accuracy * 0.15 +
        smoothness * 0.15 +
        balance * 0.10 +
        consistency * 0.10 +
        compensatory_movement * 0.30 +
        alignment * 0.20
    )

    return {
        "form_accuracy": round(form_accuracy, 1),
        "smoothness": round(smoothness, 1),
        "balance": round(balance, 1),
        "consistency": round(consistency, 1),
        "compensatory_movement": round(compensatory_movement, 1),
        "alignment": round(alignment, 1),
        "qom_score": round(qom_score, 1)
    }


# ===========================
# 8. Analyze Video (FIXED: New landmarker per analysis + fixed timestamp)
# ===========================
def analyze_video(video_path: str, body_part: str, display: bool = False) -> dict:
    # Create NEW landmarker for this analysis (fix timestamp error)
    pose_landmarker = create_pose_landmarker()
    
    cap = cv2.VideoCapture(video_path)
    
    landmarks_map = BODY_PART_LANDMARKS.get(body_part)
    if landmarks_map is None:
        cap.release()
        return {"error": f"Unsupported body_part: {body_part}", "analyzed_at": datetime.utcnow().isoformat()}

    left_lm = landmarks_map["left"]
    right_lm = landmarks_map["right"]

    all_angles = []
    left_angles = []
    right_angles = []
    frame_snapshots = []
    compensation_scores = []
    alignment_scores = []
    compensation_events = []  # Limit to 50 items

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    frame_interval_ms = 1000 / fps if fps > 0 else 33

    frame_count = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        # Calculate timestamp manually (monotonically increasing)
        timestamp_ms = int(frame_count * frame_interval_ms)
        frame_count += 1

        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        image_mp = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)

        results = pose_landmarker.detect_for_video(image_mp, timestamp_ms)

        if results.pose_landmarks and len(results.pose_landmarks) > 0:
            lm = results.pose_landmarks[0]

            left_angle = calculate_angle(lm[left_lm[0]], lm[left_lm[1]], lm[left_lm[2]])
            right_angle = calculate_angle(lm[right_lm[0]], lm[right_lm[1]], lm[right_lm[2]])
            avg_angle = round((left_angle + right_angle) / 2, 2)

            all_angles.append(avg_angle)
            left_angles.append(left_angle)
            right_angles.append(right_angle)

            # Detect Compensatory Movement
            compensation = detect_compensatory_movement(lm, body_part)
            compensation_scores.append(compensation['score'])
            
            # Limit compensation_events to 50 items (with summary)
            if len(compensation_events) < 50 and compensation['detected']:
                compensation_events.append({
                    "frame": frame_count,
                    "type": compensation['type'],
                    "severity": compensation['severity']
                })

            # Calculate Alignment Score
            alignment = calculate_alignment_score(lm, body_part)
            alignment_scores.append(alignment['score'])

            # Snapshot every 10 frames (limit to 100)
            if len(frame_snapshots) < 100 and frame_count % 10 == 0:
                frame_snapshots.append({
                    "frame": len(all_angles),
                    "left_angle": left_angle,
                    "right_angle": right_angle,
                    "avg_angle": avg_angle,
                })

        if display:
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

    if not all_angles or len(all_angles) < 5:
        return {"error": "Insufficient valid frames", "analyzed_at": datetime.utcnow().isoformat()}

    max_angle = round(max(all_angles), 2)
    min_angle = round(min(all_angles), 2)
    rom = round(max_angle - min_angle, 2)

    if rom < 10:
        return {
            "rom": rom,
            "warning": "ROM ต่ำมาก",
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    # Calculate Criteria Scores
    criteria_scores = calculate_criteria_scores(
        all_angles, frame_snapshots, compensation_scores, alignment_scores
    )

    # Add compensation summary
    compensation_summary = {
        "total_events": len(compensation_events),
        "events": compensation_events[:50],  # Limit to 50
        "most_common_type": max(set(e['type'] for e in compensation_events), key=[e['type'] for e in compensation_events].count) if compensation_events else "none",
        "severity_distribution": {
            "mild": sum(1 for e in compensation_events if e['severity'] == 'mild'),
            "moderate": sum(1 for e in compensation_events if e['severity'] == 'moderate'),
            "severe": sum(1 for e in compensation_events if e['severity'] == 'severe'),
        } if compensation_events else {}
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
        "criteria_scores": criteria_scores,
        "compensation_events": compensation_summary,
        "analyzed_at": datetime.utcnow().isoformat(),
    }


# ===========================
# 9. Calculate AI Score
# ===========================
def calculate_ai_score(patient_rom: float, target_rom: float) -> dict:
    if target_rom <= 0:
        return {"ai_score": None, "warning": "target_rom invalid"}

    ratio = patient_rom / target_rom

    if ratio > 1.2:
        return {"ai_score": None, "warning": "ROM exceeds target by >20%"}
    elif ratio > 1.0:
        return {"ai_score": 100.0, "warning": None}
    else:
        return {"ai_score": round(ratio * 100, 1), "warning": None}
