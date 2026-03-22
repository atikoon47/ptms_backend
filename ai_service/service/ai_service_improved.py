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
# 1. Initialize MediaPipe Pose Landmarker (New Task API v0.10+)
# ===========================
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'pose_landmarker_lite.task')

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


# ===========================
# 2. Pose Landmark Indices
# ===========================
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
# 3. Calculate Angle (3 points)
# ===========================
def calculate_angle(a, b, c) -> float:
    """
    Calculate angle between 3 points (a, b, c)
    b = middle point (joint)
    Returns: angle in degrees (0-180)
    """
    radians = math.atan2(c.y - b.y, c.x - b.x) - math.atan2(a.y - b.y, a.x - b.x)
    angle = abs(radians * 180.0 / math.pi)

    if angle > 180.0:
        angle = 360 - angle

    return round(angle, 2)


# ===========================
# 4. Body Part Landmarks Mapping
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
    "Ankle": {
        "left":  [PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.LEFT_FOOT_INDEX],
        "right": [PoseLandmarkIndex.RIGHT_KNEE, PoseLandmarkIndex.RIGHT_ANKLE, PoseLandmarkIndex.RIGHT_FOOT_INDEX],
    },
    "Wrist": {
        "left":  [PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_WRIST, PoseLandmarkIndex.LEFT_INDEX],
        "right": [PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_WRIST, PoseLandmarkIndex.RIGHT_INDEX],
    },
    "Neck": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.NOSE, PoseLandmarkIndex.LEFT_EAR],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.NOSE, PoseLandmarkIndex.RIGHT_EAR],
    },
    "Trunk": {
        "left":  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE],
        "right": [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE],
    },
}


# ===========================
# 5. Video Quality Validation (NEW!)
# ===========================
def validate_video_quality(video_path: str) -> dict:
    """
    Validate video quality before analysis
    
    Returns:
        {
            "valid": bool,
            "error": str (if invalid),
            "width": int,
            "height": int,
            "fps": float,
            "duration": float
        }
    """
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        return {"valid": False, "error": "Cannot open video file"}
    
    # Check resolution
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    if width < 320 or height < 240:
        cap.release()
        return {"valid": False, "error": f"Video resolution too low ({width}x{height}), minimum 320x240"}
    
    # Check FPS
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps < 10:
        cap.release()
        return {"valid": False, "error": f"FPS too low ({fps:.1f}), minimum 10 FPS"}
    
    # Check duration
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration = frame_count / fps if fps > 0 else 0
    
    if duration < 1:
        cap.release()
        return {"valid": False, "error": f"Video too short ({duration:.1f}s), minimum 1 second"}
    
    if duration > 600:
        cap.release()
        return {"valid": False, "error": f"Video too long ({duration:.0f}s), maximum 10 minutes"}
    
    cap.release()
    return {
        "valid": True,
        "width": width,
        "height": height,
        "fps": fps,
        "duration": round(duration, 2)
    }


# ===========================
# 6. Confidence Filtering (NEW!)
# ===========================
def validate_landmark_confidence(landmarks, body_part: str, min_visibility: float = 0.5) -> bool:
    """
    Validate confidence of important landmarks for specific body part
    
    Args:
        landmarks: Pose landmarks from MediaPipe
        body_part: Body part being analyzed
        min_visibility: Minimum visibility threshold (0.0-1.0)
    
    Returns:
        True if landmarks are reliable, False otherwise
    """
    # Get important landmarks for this body part
    landmarks_map = BODY_PART_LANDMARKS.get(body_part)
    if not landmarks_map:
        return False
    
    # Check both left and right sides
    important_indices = landmarks_map["left"] + landmarks_map["right"]
    
    for idx in important_indices:
        if idx < len(landmarks):
            landmark = landmarks[idx]
            # Check visibility (only available in world landmarks)
            if hasattr(landmark, 'visibility') and landmark.visibility < min_visibility:
                return False
            # Check presence
            if hasattr(landmark, 'presence') and landmark.presence < min_visibility:
                return False
    
    return True


# ===========================
# 7. Smart Frame Selection (NEW!)
# ===========================
def select_key_frames(all_angles: List[float], max_frames: int = 100) -> List[int]:
    """
    Select key frames (peaks and valleys) instead of all frames
    
    Args:
        all_angles: List of all angles
        max_frames: Maximum number of frames to return
    
    Returns:
        List of frame indices to include
    """
    if len(all_angles) <= max_frames:
        return list(range(len(all_angles)))
    
    key_frames = []
    sampling_rate = len(all_angles) // max_frames
    
    # Simple uniform sampling for now
    for i in range(0, len(all_angles), sampling_rate):
        key_frames.append(i)
    
    # Ensure last frame is included
    if key_frames[-1] != len(all_angles) - 1:
        key_frames.append(len(all_angles) - 1)
    
    return key_frames


# ===========================
# 8. Drawing Functions
# ===========================
def draw_pose_skeleton(frame, landmarks, w, h):
    """Draw pose skeleton on frame"""
    for start_idx, end_idx in POSE_CONNECTIONS:
        if start_idx < len(landmarks) and end_idx < len(landmarks):
            start_point = (int(landmarks[start_idx].x * w), int(landmarks[start_idx].y * h))
            end_point = (int(landmarks[end_idx].x * w), int(landmarks[end_idx].y * h))
            cv2.line(frame, start_point, end_point, (0, 255, 0), 2)

    for landmark in landmarks:
        point = (int(landmark.x * w), int(landmark.y * h))
        cv2.circle(frame, point, 4, (0, 255, 255), -1)


def draw_angle_on_frame(frame, landmarks, lm_list, angle, color, label, w, h):
    """Draw angle on frame"""
    def to_pixel(landmark_idx):
        p = landmarks[landmark_idx]
        return (int(p.x * w), int(p.y * h))

    pt_a = to_pixel(lm_list[0])
    pt_b = to_pixel(lm_list[1])
    pt_c = to_pixel(lm_list[2])

    cv2.line(frame, pt_a, pt_b, color, 3)
    cv2.line(frame, pt_b, pt_c, color, 3)

    cv2.circle(frame, pt_a, 8, color, -1)
    cv2.circle(frame, pt_b, 10, (0, 0, 255), -1)
    cv2.circle(frame, pt_c, 8, color, -1)

    cv2.putText(frame, f"{label}: {angle:.1f}",
                (pt_b[0] + 15, pt_b[1] - 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)


# ===========================
# 9. Main Analysis Function (IMPROVED!)
# ===========================
def analyze_video(video_path: str, body_part: str, display: bool = False) -> dict:
    """
    Analyze video with MediaPipe Pose (IMPROVED VERSION)
    
    IMPROVEMENTS:
    - Video quality validation
    - Confidence filtering
    - Smart frame selection
    - Better error handling
    
    Parameters:
        video_path: Path to video file
        body_part: "Elbow", "Knee", "Shoulder", etc.
        display: True = show visualization window
    
    Returns:
        {
            "rom": float,
            "ai_score": float (if target_rom provided),
            "angle_landmark": { body_part, max_angle, min_angle, rom, frames },
            "quality_metrics": { total_frames, analyzed_frames, filtered_frames },
            "analyzed_at": ISO string
        }
    """
    
    # --- 9.1 Validate video quality ---
    quality_check = validate_video_quality(video_path)
    if not quality_check["valid"]:
        return {
            "error": quality_check["error"],
            "analyzed_at": datetime.utcnow().isoformat(),
        }
    
    # --- 9.2 Open video ---
    cap = cv2.VideoCapture(video_path)
    
    # --- 9.3 Check body part ---
    landmarks_map = BODY_PART_LANDMARKS.get(body_part)
    if landmarks_map is None:
        cap.release()
        return {
            "error": f"Unsupported body_part: {body_part}. Supported: {list(BODY_PART_LANDMARKS.keys())}",
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    left_lm = landmarks_map["left"]
    right_lm = landmarks_map["right"]

    # --- 9.4 Prepare data storage ---
    all_angles = []
    left_angles = []
    right_angles = []
    frame_snapshots = []
    
    # Quality metrics
    total_frames = 0
    filtered_frames = 0
    analyzed_frames = 0

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    # --- 9.5 Process frames ---
    frame_count = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        frame_count += 1
        total_frames = frame_count

        # Get frame timestamp
        timestamp_ms = int(cap.get(cv2.CAP_PROP_POS_MSEC))

        # Convert to RGB
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        image_mp = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)

        # Detect pose
        results = pose_landmarker.detect_for_video(image_mp, timestamp_ms)

        if results.pose_landmarks and len(results.pose_landmarks) > 0:
            lm = results.pose_landmarks[0]

            # NEW: Check landmark confidence
            if not validate_landmark_confidence(lm, body_part):
                filtered_frames += 1
                continue  # Skip this frame

            # Calculate angles
            left_angle = calculate_angle(lm[left_lm[0]], lm[left_lm[1]], lm[left_lm[2]])
            right_angle = calculate_angle(lm[right_lm[0]], lm[right_lm[1]], lm[right_lm[2]])
            avg_angle = round((left_angle + right_angle) / 2, 2)

            all_angles.append(avg_angle)
            left_angles.append(left_angle)
            right_angles.append(right_angle)
            analyzed_frames += 1

            # Snapshot every 10 frames
            if len(frame_snapshots) < 100:  # Limit snapshots
                frame_snapshots.append({
                    "frame": len(all_angles),
                    "left_angle": left_angle,
                    "right_angle": right_angle,
                    "avg_angle": avg_angle,
                })

            # Display mode
            if display:
                draw_pose_skeleton(frame, lm, w, h)
                draw_angle_on_frame(frame, lm, left_lm, left_angle, (0, 255, 255), "L", w, h)
                draw_angle_on_frame(frame, lm, right_lm, right_angle, (0, 255, 255), "R", w, h)

                cv2.rectangle(frame, (0, 0), (w, 60), (0, 0, 0), -1)
                cv2.putText(frame,
                            f"{body_part} | L:{left_angle:.1f} R:{right_angle:.1f} AVG:{avg_angle:.1f}",
                            (10, 40),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)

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

    # --- 9.6 Calculate results ---
    if len(all_angles) < 5:  # Minimum frames for reliable analysis
        return {
            "error": f"Insufficient valid frames ({len(all_angles)}). Please ensure good lighting and clear view.",
            "quality_metrics": {
                "total_frames": total_frames,
                "analyzed_frames": analyzed_frames,
                "filtered_frames": filtered_frames,
                "analysis_rate": f"{(analyzed_frames / max(total_frames, 1) * 100):.1f}%"
            },
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    max_angle = round(max(all_angles), 2)
    min_angle = round(min(all_angles), 2)
    rom = round(max_angle - min_angle, 2)

    # Check for low ROM
    if rom < 10:
        return {
            "rom": rom,
            "warning": "ROM ต่ำมาก — อาจเลือก body_part ไม่ตรงกับท่าในคลิป หรือการเคลื่อนไหวไม่ชัดเจน",
            "quality_metrics": {
                "total_frames": total_frames,
                "analyzed_frames": analyzed_frames,
                "filtered_frames": filtered_frames,
                "analysis_rate": f"{(analyzed_frames / max(total_frames, 1) * 100):.1f}%"
            },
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
        "quality_metrics": {
            "total_frames": total_frames,
            "analyzed_frames": analyzed_frames,
            "filtered_frames": filtered_frames,
            "analysis_rate": f"{(analyzed_frames / max(total_frames, 1) * 100):.1f}%",
            "video_quality": quality_check
        },
        "analyzed_at": datetime.utcnow().isoformat(),
    }


# ===========================
# 10. AI Score Calculation
# ===========================
def calculate_ai_score(patient_rom: float, target_rom: float) -> dict:
    """
    Compare patient ROM against PT reference
    
    Parameters:
        patient_rom: Patient's ROM from video
        target_rom: Target ROM from PT video
    
    Returns:
        { "ai_score": float, "warning": str or None }
    """
    if target_rom <= 0:
        return {"ai_score": None, "warning": "target_rom invalid"}

    ratio = patient_rom / target_rom

    if ratio > 1.2:
        return {
            "ai_score": None,
            "warning": "ROM exceeds target by >20% - possible incorrect form"
        }
    elif ratio > 1.0:
        return {"ai_score": 100.0, "warning": None}
    else:
        return {
            "ai_score": round(ratio * 100, 1),
            "warning": None
        }
