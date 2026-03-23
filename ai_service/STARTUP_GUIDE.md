# AI Service Startup Guide

## Prerequisites

Make sure you have Python 3.8+ installed:
```bash
python --version
```

## Installation

1. **Navigate to AI Service directory:**
```bash
cd ptms/ai_service
```

2. **Create virtual environment (recommended):**
```bash
python -m venv venv
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Linux/Mac
```

3. **Install dependencies:**
```bash
pip install -r requirements.txt
```

4. **Download MediaPipe Pose Landmarker model:**
   - Download from: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
   - Place it in: `ptms/ai_service/models/pose_landmarker_lite.task`

```bash
# Create models directory
mkdir models
cd models

# Download using PowerShell (Windows)
Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" -OutFile "pose_landmarker_lite.task"

# Or using curl (Linux/Mac)
curl -L "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" -o "pose_landmarker_lite.task"
```

## Running the AI Service

1. **Start the FastAPI server:**
```bash
cd ptms/ai_service
python main.py
```

2. **Verify it's running:**
   - Open browser: http://localhost:8000
   - You should see: `{"status": "PTMS AI Service running"}`
   - API Docs: http://localhost:8000/docs

## Testing the AI Service

**Option 1: Using Swagger UI**
1. Go to http://localhost:8000/docs
2. Click on `POST /analyze`
3. Upload a video file
4. Enter `body_part`: "Knee" or "Shoulder" or "Elbow"
5. Enter `target_rom`: 90 (for example)
6. Click "Execute"
7. You should get a response with:
   - `rom`: Range of Motion
   - `ai_score`: Overall AI score
   - `angle_landmark`: Detailed angle data
   - `criteria_scores`: Form accuracy, smoothness, balance, consistency

**Option 2: Using curl**
```bash
curl -X POST "http://localhost:8000/analyze" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@/path/to/your/video.mp4" \
  -F "body_part=Knee" \
  -F "target_rom=90"
```

## Expected Response

```json
{
  "rom": 85.5,
  "angle_landmark": {
    "body_part": "Knee",
    "max_angle": 135.2,
    "min_angle": 49.7,
    "rom": 85.5,
    "total_frames_analyzed": 180,
    "frames": [
      {
        "frame": 1,
        "left_angle": 135.2,
        "right_angle": 133.8,
        "avg_angle": 134.5
      }
      // ... more frames
    ]
  },
  "analyzed_at": "2025-03-23T10:30:00.000Z",
  "criteria_scores": {
    "form_accuracy": 85.5,
    "smoothness": 78.2,
    "balance": 92.1,
    "consistency": 88.3
  },
  "ai_score": 95.0,
  "warning": null
}
```

## Troubleshooting

### Error: "Pose landmarker model not found"
**Solution:** Download the model file and place it in `ptms/ai_service/models/pose_landmarker_lite.task`

### Error: "Port 8000 already in use"
**Solution:** Change the port in `main.py`:
```python
uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
```
Then update `.env`: `AI_SERVICE_URL=http://localhost:8001`

### Error: "MediaPipe failed to initialize"
**Solution:** Make sure you have the correct version of MediaPipe:
```bash
pip install mediapipe>=0.10.0,<0.11.0
```

### Video analysis returns None for ai_score
**Possible causes:**
1. No pose detected in video - ensure good lighting and full body visible
2. Wrong body_part specified - match the exercise type
3. Video too short - need at least 2-3 seconds of movement

## Integration with Backend

The NestJS backend automatically calls this AI service when a patient uploads a video:

1. Patient uploads video → `POST /api/patient-video`
2. Backend saves video → calls AI service `POST http://localhost:8000/analyze`
3. AI service returns analysis → Backend saves `ai_score` and `angle_landmark` to database
4. Frontend polls for results → Shows AI scores to user

## Production Deployment

For production, you should:
1. Run AI service on a separate server/container
2. Use environment variable for AI service URL: `AI_SERVICE_URL=http://your-ai-server:8000`
3. Consider using GPU acceleration for faster inference
4. Set up monitoring and logging
5. Implement rate limiting and queuing for multiple requests
