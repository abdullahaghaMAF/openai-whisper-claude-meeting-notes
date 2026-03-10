from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import os
import tempfile
from notes_generator import MeetingNotesGenerator

app = FastAPI(title="Meeting Notes Generator API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

generator = MeetingNotesGenerator()


@app.get("/")
def root():
    return {"status": "ok", "message": "Meeting Notes Generator API is running"}


@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Step 1: Transcribe audio using OpenAI Whisper."""
    allowed = [".mp3", ".mp4", ".wav", ".m4a", ".webm", ".ogg", ".flac"]
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    try:
        content = await file.read()
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        transcript = await generator.transcribe(tmp_path, file.filename)
        os.unlink(tmp_path)

        return {
            "transcript": transcript["text"],
            "language": transcript.get("language", "en"),
            "duration": transcript.get("duration"),
            "filename": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate-notes")
async def generate_notes(request: dict):
    """Step 2: Generate structured meeting notes from transcript using Claude."""
    transcript = request.get("transcript", "").strip()
    meeting_title = request.get("meeting_title", "Meeting")
    meeting_date = request.get("meeting_date", "")

    if not transcript:
        raise HTTPException(status_code=400, detail="Transcript is required")

    try:
        notes = await generator.generate_notes(transcript, meeting_title, meeting_date)
        return {"notes": notes}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/text-to-speech")
async def text_to_speech(request: dict):
    """Step 3: Convert meeting summary to audio using OpenAI TTS."""
    text = request.get("text", "").strip()
    voice = request.get("voice", "alloy")  # alloy, echo, fable, onyx, nova, shimmer

    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    if len(text) > 4096:
        text = text[:4096]

    try:
        audio_path = await generator.text_to_speech(text, voice)
        return FileResponse(
            audio_path,
            media_type="audio/mpeg",
            filename="meeting_summary.mp3",
            headers={"Content-Disposition": "attachment; filename=meeting_summary.mp3"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/process-full")
async def process_full(
    file: UploadFile = File(...),
    meeting_title: str = "Meeting",
    meeting_date: str = "",
    voice: str = "alloy"
):
    """Full pipeline: audio → transcript → notes (no TTS in this endpoint)."""
    allowed = [".mp3", ".mp4", ".wav", ".m4a", ".webm", ".ogg", ".flac"]
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    try:
        content = await file.read()
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        transcript = await generator.transcribe(tmp_path, file.filename)
        os.unlink(tmp_path)

        notes = await generator.generate_notes(
            transcript["text"], meeting_title, meeting_date
        )

        return {
            "transcript": transcript["text"],
            "language": transcript.get("language", "en"),
            "notes": notes
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/voices")
def get_voices():
    return {
        "voices": [
            {"id": "alloy", "description": "Neutral, balanced"},
            {"id": "echo", "description": "Clear, professional"},
            {"id": "fable", "description": "Warm, British"},
            {"id": "onyx", "description": "Deep, authoritative"},
            {"id": "nova", "description": "Friendly, energetic"},
            {"id": "shimmer", "description": "Soft, calm"},
        ]
    }
