import os
import shutil
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from service.ai_service import analyze_video, calculate_ai_score
import uvicorn

app = FastAPI(
    title="PTMS AI Service",
    description="MediaPipe Video Analysis for Physical Therapy",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("./temp_videos", exist_ok=True)


@app.get("/")
def read_root():
    return {"status": "PTMS AI Service running"}


@app.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    body_part: str = Form(...),
    target_rom: float = Form(None),
):
    """
    รับวิดีโอ + body_part → วิเคราะห์ด้วย MediaPipe
    ถ้ามี target_rom → คำนวณ ai_score เทียบกับ PT video
    """
    import traceback
    
    # ตรวจว่าเป็นไฟล์วิดีโอ
    if file.content_type and not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File must be a video")

    temp_path = f"./temp_videos/{file.filename}"
    print(f"[FastAPI] Saving file to: {temp_path}")
    
    try:
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        print(f"[FastAPI] File saved successfully")

        print(f"[FastAPI] Calling analyze_video with path={temp_path}, body_part={body_part}")
        result = analyze_video(temp_path, body_part)
        print(f"[FastAPI] analyze_video result: {result}")

        # ถ้ามี target_rom → คำนวณ ai_score
        if target_rom and result.get("rom"):
            print(f"[FastAPI] Calculating ai_score with rom={result['rom']}, target_rom={target_rom}")
            score_data = calculate_ai_score(result["rom"], target_rom)
            
            result["ai_score"] = score_data["ai_score"]
            result["warning"] = score_data["warning"]
            
            # รวม form_accuracy เข้ากับ criteria_scores
            if "criteria_scores" not in result:
                result["criteria_scores"] = {}
            result["criteria_scores"]["form_accuracy"] = score_data["form_accuracy"]
            
            print(f"[FastAPI] ai_score results: {score_data}")
    except Exception as e:
        error_trace = traceback.format_exc()
        print(f"[FastAPI] Error: {error_trace}")
        raise HTTPException(status_code=500, detail=f"{str(e)}\n\n{error_trace}")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
            print(f"[FastAPI] Cleaned up temp file")

    return result


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)