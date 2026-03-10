import os
import json
import tempfile
import anthropic
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
anthropic_client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

NOTES_PROMPT = """You are an expert meeting notes assistant. Given a raw meeting transcript, extract and structure the key information.

Return ONLY a valid JSON object with this exact structure — no markdown, no explanation:
{
  "summary": "<2-3 sentence overview of what the meeting was about>",
  "attendees": ["<name or role if mentioned>"],
  "key_decisions": ["<decision made during the meeting>"],
  "action_items": [
    {
      "task": "<what needs to be done>",
      "owner": "<who is responsible, or 'TBD' if not mentioned>",
      "due_date": "<due date if mentioned, or 'Not specified'>"
    }
  ],
  "discussion_points": ["<main topic discussed>"],
  "next_meeting": "<next meeting date/time if mentioned, or 'Not scheduled'>",
  "sentiment": "Positive" | "Neutral" | "Negative",
  "duration_estimate": "<estimated meeting length based on content>",
  "tts_summary": "<a concise 2-3 sentence summary suitable for text-to-speech playback, written in natural spoken language>"
}"""


class MeetingNotesGenerator:

    async def transcribe(self, audio_path: str, filename: str) -> dict:
        """Transcribe audio using OpenAI Whisper API."""
        with open(audio_path, "rb") as audio_file:
            response = await openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=(filename, audio_file),
                response_format="verbose_json"
            )

        return {
            "text": response.text,
            "language": getattr(response, "language", "en"),
            "duration": getattr(response, "duration", None)
        }

    async def generate_notes(
        self,
        transcript: str,
        meeting_title: str = "Meeting",
        meeting_date: str = ""
    ) -> dict:
        """Generate structured meeting notes from transcript using Claude."""
        context = f"Meeting Title: {meeting_title}"
        if meeting_date:
            context += f"\nMeeting Date: {meeting_date}"

        message = anthropic_client.messages.create(
            model="claude-opus-4-6",
            max_tokens=2000,
            messages=[
                {
                    "role": "user",
                    "content": f"{NOTES_PROMPT}\n\n{context}\n\nTranscript:\n{transcript}"
                }
            ]
        )

        raw = message.content[0].text.strip()

        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        notes = json.loads(raw)
        notes["meeting_title"] = meeting_title
        notes["meeting_date"] = meeting_date
        return notes

    async def text_to_speech(self, text: str, voice: str = "alloy") -> str:
        """Convert text to speech using OpenAI TTS API. Returns path to audio file."""
        response = await openai_client.audio.speech.create(
            model="tts-1",
            voice=voice,
            input=text
        )

        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
        tmp.close()
        response.stream_to_file(tmp.name)
        return tmp.name
