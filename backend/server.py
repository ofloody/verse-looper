import os
import uuid
import json
import asyncio
import subprocess
import threading
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

# Model cache lives outside the project
TORCH_HOME = os.environ.get("TORCH_HOME", os.path.expanduser("~/.cache/verse-looper/torch"))
os.environ["TORCH_HOME"] = TORCH_HOME

OUTPUT_DIR = Path(__file__).parent / "output"
OUTPUT_DIR.mkdir(exist_ok=True)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve processed stems as static files
app.mount("/api/stems", StaticFiles(directory=str(OUTPUT_DIR)), name="stems")

# In-memory job state
jobs: dict[str, dict] = {}


class ProcessRequest(BaseModel):
    url: str


def is_youtube_url(url: str) -> bool:
    return any(domain in url for domain in ["youtube.com/watch", "youtu.be/", "youtube.com/shorts/"])


def process_audio(job_id: str, url: str):
    job_dir = OUTPUT_DIR / job_id
    job_dir.mkdir(exist_ok=True)
    original = job_dir / "original.wav"

    try:
        # Download
        jobs[job_id]["status"] = "downloading"
        result = subprocess.run(
            [
                "yt-dlp",
                "-x",
                "--audio-format", "wav",
                "-o", str(original),
                "--no-playlist",
                "--max-filesize", "100M",
                url,
            ],
            capture_output=True,
            text=True,
            timeout=300,
        )
        if result.returncode != 0:
            jobs[job_id] = {"status": "error", "message": f"Download failed: {result.stderr[:500]}"}
            return

        if not original.exists():
            # yt-dlp sometimes adds extension
            candidates = list(job_dir.glob("original.*"))
            if candidates:
                original = candidates[0]
            else:
                jobs[job_id] = {"status": "error", "message": "Download produced no output file"}
                return

        # Separate stems
        jobs[job_id]["status"] = "separating"
        result = subprocess.run(
            [
                "python", "-m", "demucs",
                "--two-stems=vocals",
                "-o", str(job_dir / "separated"),
                "--filename", "{stem}.{ext}",
                str(original),
            ],
            capture_output=True,
            text=True,
            timeout=600,
            env={**os.environ, "TORCH_HOME": TORCH_HOME},
        )
        if result.returncode != 0:
            jobs[job_id] = {"status": "error", "message": f"Separation failed: {result.stderr[:500]}"}
            return

        # Find the output files - demucs puts them in separated/htdemucs/
        separated_dir = job_dir / "separated" / "htdemucs"
        if not separated_dir.exists():
            # Try other model names
            separated_dir = next((job_dir / "separated").iterdir(), None)

        if separated_dir is None or not separated_dir.exists():
            jobs[job_id] = {"status": "error", "message": "Separation produced no output"}
            return

        # Find the track subdirectory
        track_dirs = [d for d in separated_dir.iterdir() if d.is_dir()]
        if not track_dirs:
            jobs[job_id] = {"status": "error", "message": "No track directory in separation output"}
            return

        track_dir = track_dirs[0]

        # Move stems to job root for easy serving
        stems = []
        for stem_file in track_dir.glob("*.wav"):
            dest = job_dir / stem_file.name
            stem_file.rename(dest)
            stems.append(stem_file.stem)

        # Clean up
        import shutil
        shutil.rmtree(job_dir / "separated", ignore_errors=True)
        original.unlink(missing_ok=True)

        jobs[job_id] = {"status": "done", "stems": stems}

    except subprocess.TimeoutExpired:
        jobs[job_id] = {"status": "error", "message": "Processing timed out"}
    except Exception as e:
        jobs[job_id] = {"status": "error", "message": str(e)}


@app.post("/api/process")
def start_processing(req: ProcessRequest):
    if not is_youtube_url(req.url):
        raise HTTPException(400, "Invalid YouTube URL")

    job_id = str(uuid.uuid4())[:8]
    jobs[job_id] = {"status": "queued"}

    thread = threading.Thread(target=process_audio, args=(job_id, req.url), daemon=True)
    thread.start()

    return {"job_id": job_id}


@app.get("/api/status/{job_id}")
async def job_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")

    async def event_stream():
        last_status = None
        while True:
            job = jobs.get(job_id, {})
            current_status = job.get("status")

            if current_status != last_status:
                yield f"data: {json.dumps(job)}\n\n"
                last_status = current_status

            if current_status in ("done", "error"):
                break

            await asyncio.sleep(0.5)

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.on_event("startup")
def check_model():
    model_path = Path(TORCH_HOME) / "hub"
    if not model_path.exists() or not any(model_path.iterdir()):
        print("\n" + "=" * 60)
        print("Demucs model not found!")
        print("Run: ./scripts/setup-model.sh")
        print("=" * 60 + "\n")
    else:
        print("Demucs model found.")
