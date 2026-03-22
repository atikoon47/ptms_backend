# PTMS AI Service

Physical Therapy Movement Analysis Service using MediaPipe Pose Landmark Detection.

## Overview

This service provides AI-powered movement analysis for physical therapy applications. It uses MediaPipe's pose landmarker to detect body landmarks from video input and calculate joint angles to assess patient movement quality.

### Features

- 🎯 **33-Point Pose Detection** - Accurate body landmark detection using MediaPipe
- 📐 **Joint Angle Measurement** - Calculate angles for 8 body parts (Elbow, Shoulder, Knee, Hip, Ankle, Wrist, Neck, Trunk)
- 📊 **ROM (Range of Motion) Analysis** - Track min/max angles and range of motion
- 🤖 **AI Scoring** - Compare patient ROM against target/PT reference values
- 🖥️ **Real-time Display Mode** - Optional visual feedback with skeleton overlay
- 🚀 **FastAPI Backend** - RESTful API with file upload support

## Installation

### Prerequisites

- Python 3.8 or higher
- pip package manager
- 500MB+ free disk space (for model files)

### Setup

1. **Navigate to the ai_service directory:**
   ```bash
   cd "C:\Users\COMPUTER\Documents\Tools Project For Team\ptms\ai_service"
   ```

2. **Create a virtual environment (recommended):**
   ```bash
   python -m venv venv
   venv\Scripts\activate  # Windows
   # source venv/bin/activate  # Linux/Mac
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Verify model file exists:**
   ```bash
   dir models\pose_landmarker_lite.task
   ```
   
   If missing, download manually:
   ```bash
   curl -L -o models\pose_landmarker_lite.task ^
     https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
   ```

## Usage

### Start the Server

```bash
python main.py
```

The API will be available at: `http://localhost:8000`

API documentation (Swagger UI): `http://localhost:8000/docs`

### API Endpoints

#### `GET /`
Health check endpoint.

**Response:**
```json
{ "status": "PTMS AI Service running" }
```

#### `POST /analyze`
Analyze a video file for pose estimation and angle measurement.

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `file` | UploadFile | Yes | Video file (MP4, AVI, etc.) |
| `body_part` | string | Yes | Body part to analyze: Elbow, Shoulder, Knee, Hip, Ankle, Wrist, Neck, Trunk |
| `target_rom` | float | No | Target ROM value for AI scoring |

**Example (curl):**
```bash
curl -X POST "http://localhost:8000/analyze" \
  -F "file=@patient_video.mp4" \
  -F "body_part=Elbow" \
  -F "target_rom=150.0"
```

**Example (Python):**
```python
import requests

files = {'file': open('patient_video.mp4', 'rb')}
data = {'body_part': 'Elbow', 'target_rom': 150.0}

response = requests.post('http://localhost:8000/analyze', files=files, data=data)
result = response.json()
```

**Response:**
```json
{
  "rom": 145.5,
  "ai_score": 97.0,
  "warning": null,
  "angle_landmark": {
    "body_part": "Elbow",
    "max_angle": 160.25,
    "min_angle": 14.75,
    "rom": 145.5,
    "total_frames_analyzed": 240,
    "frames": [
      {
        "frame": 10,
        "left_angle": 145.2,
        "right_angle": 146.8,
        "avg_angle": 146.0
      }
    ]
  },
  "analyzed_at": "2026-03-22T18:30:00.000000"
}
```

## Supported Body Parts

| Body Part | Left Landmarks | Right Landmarks |
|-----------|----------------|-----------------|
| **Elbow** | Shoulder → Elbow → Wrist | Shoulder → Elbow → Wrist |
| **Shoulder** | Elbow → Shoulder → Hip | Elbow → Shoulder → Hip |
| **Knee** | Hip → Knee → Ankle | Hip → Knee → Ankle |
| **Hip** | Shoulder → Hip → Knee | Shoulder → Hip → Knee |
| **Ankle** | Knee → Ankle → Foot Index | Knee → Ankle → Foot Index |
| **Wrist** | Elbow → Wrist → Index | Elbow → Wrist → Index |
| **Neck** | Shoulder → Nose → Ear | Shoulder → Nose → Ear |
| **Trunk** | Shoulder → Hip → Knee | Shoulder → Hip → Knee |

## AI Score Calculation

The AI score compares patient ROM against a target ROM (from PT reference video):

| Ratio (Patient/Target) | Score | Interpretation |
|------------------------|-------|----------------|
| > 110% | `null` | Possible incorrect form |
| 100-110% | 100 | Exceeds target (capped) |
| < 100% | ratio × 100 | Proportional score |

## Architecture

```
ai_service/
├── main.py              # FastAPI application
├── requirements.txt     # Python dependencies
├── README.md           # This file
├── models/
│   └── pose_landmarker_lite.task  # MediaPipe model (5.6 MB)
└── service/
    ├── ai_service.py    # Core analysis logic
    └── test.py          # Unit tests
```

## Configuration

### Environment Variables (Optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 8000 | Server port |
| `HOST` | 0.0.0.0 | Server host |
| `RELOAD` | true | Auto-reload on changes |

### Model Options

The service uses `pose_landmarker_lite.task` by default. For higher accuracy, you can download heavier models:

| Model | Size | Accuracy | Speed |
|-------|------|----------|-------|
| `lite` | 5.6 MB | Good | Fast |
| `full` | 25 MB | Better | Medium |
| `heavy` | 65 MB | Best | Slow |

Download and update `MODEL_PATH` in `service/ai_service.py`:
```python
MODEL_PATH = "models/pose_landmarker_full.task"  # or heavy
```

## Troubleshooting

### Error: "module 'mediapipe' has no attribute 'solutions'"

This service requires MediaPipe 0.10+. Ensure correct version:
```bash
pip install "mediapipe>=0.10.0,<0.11.0"
```

### Error: "Pose landmarker model not found"

Download the model file:
```bash
curl -L -o models\pose_landmarker_lite.task ^
  https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
```

### Error: "ROM ต่ำมาก" (ROM too low)

This warning indicates the selected body part may not match the movement in the video. Try:
1. Selecting a different body part
2. Ensuring the person is fully visible in frame
3. Checking video quality and lighting

### Display Mode Issues

If using `display=True` and no window appears:
- Ensure you're running in a desktop environment (not headless server)
- Check that OpenCV can access your display

## Performance

| Video Resolution | Processing Speed | Memory Usage |
|------------------|------------------|--------------|
| 480p | ~30 FPS | ~200 MB |
| 720p | ~20 FPS | ~300 MB |
| 1080p | ~10 FPS | ~500 MB |

*Tested on Intel i7, 16GB RAM, no GPU acceleration*

## License

This project is part of the PTMS (Physical Therapy Movement System).

## Contributing

1. Create feature branch
2. Make changes
3. Add/update tests
4. Submit pull request

## Support

For issues or questions, please contact the development team.
