# Meeting Notes Generator

AI-powered meeting notes from audio recordings. Upload any audio file — Whisper transcribes it, Claude structures the notes, and OpenAI TTS reads the summary back to you.

---

## Features

- **Audio Transcription** — OpenAI Whisper supports MP3, WAV, M4A, MP4, WebM, OGG, FLAC
- **Structured Notes** — Claude AI extracts summary, action items (with owner + due date), key decisions, discussion points, attendees
- **TTS Playback** — Listen to the meeting summary in 6 different voices via OpenAI TTS
- **Editable Transcript** — Review and edit the transcript before generating notes
- **Sentiment Detection** — Meeting tone classified as Positive / Neutral / Negative
- **3-Step Workflow** — Upload → Transcript → Notes

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Transcription | OpenAI Whisper (`whisper-1`) |
| Notes Generation | Claude API (`claude-opus-4-6`) via Anthropic Messages API |
| Text to Speech | OpenAI TTS (`tts-1`) — 6 voices |
| Backend | Python, FastAPI, Uvicorn |
| Frontend | React + Tailwind CSS |

---

## Project Structure

```
meeting-notes/
├── main.py                  # FastAPI — transcribe, generate-notes, text-to-speech
├── notes_generator.py       # Whisper + Claude + TTS integration
├── frontend/
│   └── src/
│       └── App.jsx          # React 3-step UI
├── .env                     # API keys (not committed)
├── .env.example
├── requirements.txt
└── README.md
```

---

## Setup

### Backend

```bash
git clone https://github.com/abdullahaghaMAF/openai-whisper-claude-meeting-notes.git
cd openai-whisper-claude-meeting-notes

python -m venv venv
venv\Scripts\activate       # Windows
source venv/bin/activate    # Mac/Linux

pip install -r requirements.txt

copy .env.example .env      # Windows
cp .env.example .env        # Mac/Linux
# Add your OPENAI_API_KEY and ANTHROPIC_API_KEY

uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000)

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/transcribe` | Upload audio → Whisper transcript |
| `POST` | `/generate-notes` | Transcript → Claude structured notes |
| `POST` | `/text-to-speech` | Text → MP3 audio via OpenAI TTS |
| `POST` | `/process-full` | Audio → transcript + notes in one call |
| `GET`  | `/voices` | List available TTS voices |

---

## Notes Output Format

```json
{
  "summary": "Team discussed Q3 roadmap...",
  "attendees": ["Sarah (PM)", "John (Dev)"],
  "key_decisions": ["Launch date set for October 15"],
  "action_items": [
    { "task": "Finalize API specs", "owner": "John", "due_date": "September 30" }
  ],
  "discussion_points": ["API performance", "Mobile rollout timeline"],
  "next_meeting": "October 1, 10am",
  "sentiment": "Positive",
  "tts_summary": "The team aligned on the Q3 launch..."
}
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI key for Whisper + TTS |
| `ANTHROPIC_API_KEY` | Anthropic key for Claude notes generation |

---

## License

MIT License
