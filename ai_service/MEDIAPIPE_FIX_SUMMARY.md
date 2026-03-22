# MediaPipe 0.10+ Compatibility Fix

## Problem
The ai_service module was failing with error:
```
AttributeError: module 'mediapipe' has no attribute 'solutions'
```

This occurred because MediaPipe version 0.10.33 removed the deprecated `solutions` module and migrated to the new Tasks API.

## Changes Made

### 1. Updated `service/ai_service.py`

#### Imports and Initialization
- Changed from `mp.solutions.pose` to the new Task API: `mediapipe.tasks.python.vision.PoseLandmarker`
- Added model file requirement: `pose_landmarker_lite.task`
- Created custom `PoseLandmarkIndex` class for landmark indices (0-32)
- Defined `POSE_CONNECTIONS` list for skeleton drawing

#### Custom Drawing Functions
Since `mp.solutions.drawing_utils` is deprecated, added custom implementations:
- `draw_pose_skeleton(frame, landmarks, w, h)` - Draws skeleton connections and landmark points
- `draw_angle_on_frame()` - Updated to work with new landmark format

#### Updated `analyze_video()` Function
- Changed from context manager (`with mp_pose.Pose(...)`) to direct detector usage
- Uses `pose_landmarker.detect_for_video(image_mp, timestamp_ms)` for video processing
- Processes frames using `mp.Image` object with `mp.ImageFormat.SRGB`
- Updated landmark access from `.pose_landmarks.landmark` to `.pose_landmarks[0]`

### 2. Added Model File
- Downloaded `pose_landmarker_lite.task` (5.6 MB) to `models/` directory
- Model URL: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task

### 3. Updated `requirements.txt`
Changed from:
```txt
mediapipe<0.10.0  # Old - tried to use old version
```
To:
```txt
mediapipe>=0.10.0  # New - requires 0.10+ for Task API
```

## Testing
All imports verified successfully:
```bash
python -c "from service.ai_service import analyze_video, calculate_ai_score; print('OK')"
```

## Key API Changes Summary

| Old API (pre-0.10) | New API (0.10+) |
|-------------------|----------------|
| `mp.solutions.pose.Pose()` | `vision.PoseLandmarker.create_from_options()` |
| `pose.process(image)` | `pose_landmarker.detect_for_video(image, timestamp_ms)` |
| `results.pose_landmarks.landmark` | `results.pose_landmarks[0]` |
| `mp.solutions.drawing_utils.draw_landmarks()` | Custom `draw_pose_skeleton()` function |
| No model file required | Requires `.task` model file |

## References
- [MediaPipe Pose Landmarker Documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)
- [GitHub Issue #6206 - Drawing utils deprecation](https://github.com/google-ai-edge/mediapipe/issues/6206)
