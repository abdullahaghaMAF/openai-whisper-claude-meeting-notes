import { useState, useRef } from "react";

const API_URL = "http://localhost:8000";

const SENTIMENT_COLOR = {
  Positive: "text-green-600 bg-green-50",
  Neutral: "text-yellow-600 bg-yellow-50",
  Negative: "text-red-600 bg-red-50",
};

export default function App() {
  const [step, setStep] = useState(1); // 1=upload, 2=transcript, 3=notes
  const [file, setFile] = useState(null);
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState("");
  const [notes, setNotes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState("");
  const [voice, setVoice] = useState("alloy");
  const [ttsLoading, setTtsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const audioRef = useRef(null);

  const voices = [
    { id: "alloy", label: "Alloy — Neutral" },
    { id: "echo", label: "Echo — Professional" },
    { id: "fable", label: "Fable — Warm" },
    { id: "onyx", label: "Onyx — Deep" },
    { id: "nova", label: "Nova — Friendly" },
    { id: "shimmer", label: "Shimmer — Calm" },
  ];

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const handleTranscribe = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setLoadingMsg("Transcribing audio with Whisper...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_URL}/transcribe`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Transcription failed");
      }
      const data = await res.json();
      setTranscript(data.transcript);
      setLanguage(data.language);
      setStep(2);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNotes = async () => {
    setLoading(true);
    setError("");
    setLoadingMsg("Generating meeting notes with Claude AI...");
    try {
      const res = await fetch(`${API_URL}/generate-notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          meeting_title: meetingTitle || "Meeting",
          meeting_date: meetingDate,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Notes generation failed");
      }
      const data = await res.json();
      setNotes(data.notes);
      setStep(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTTS = async () => {
    if (!notes?.tts_summary) return;
    setTtsLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/text-to-speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: notes.tts_summary, voice }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      setTimeout(() => audioRef.current?.play(), 100);
    } catch (e) {
      setError(e.message);
    } finally {
      setTtsLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setFile(null);
    setTranscript("");
    setNotes(null);
    setAudioUrl(null);
    setError("");
    setMeetingTitle("");
    setMeetingDate("");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Meeting Notes Generator</h1>
            <p className="text-sm text-gray-500">Whisper transcription + Claude AI + TTS playback</p>
          </div>
          <div className="flex gap-2">
            {["Upload", "Transcript", "Notes"].map((s, i) => (
              <div key={s} className={`flex items-center gap-1`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold
                  ${step > i+1 ? "bg-green-500 text-white" :
                    step === i+1 ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}>
                  {step > i+1 ? "✓" : i+1}
                </div>
                <span className={`text-sm ${step === i+1 ? "font-semibold text-blue-600" : "text-gray-400"}`}>{s}</span>
                {i < 2 && <span className="text-gray-300 mx-1">→</span>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* STEP 1: Upload */}
        {step === 1 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload Audio File</h2>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Title</label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Q3 Planning Meeting"
                  value={meetingTitle}
                  onChange={e => setMeetingTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Date</label>
                <input
                  type="date"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={meetingDate}
                  onChange={e => setMeetingDate(e.target.value)}
                />
              </div>
            </div>

            <div
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all
                ${file ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-blue-400 hover:bg-blue-50"}`}
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => document.getElementById("fileInput").click()}
            >
              <input
                id="fileInput"
                type="file"
                accept=".mp3,.mp4,.wav,.m4a,.webm,.ogg,.flac"
                className="hidden"
                onChange={handleFileChange}
              />
              {file ? (
                <div>
                  <div className="text-4xl mb-2">🎵</div>
                  <p className="font-semibold text-blue-700">{file.name}</p>
                  <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <p className="text-xs text-gray-400 mt-1">Click to change file</p>
                </div>
              ) : (
                <div>
                  <div className="text-4xl mb-2">🎤</div>
                  <p className="font-semibold text-gray-700">Drop audio file here or click to browse</p>
                  <p className="text-sm text-gray-400 mt-1">Supports MP3, WAV, M4A, MP4, WebM, OGG, FLAC</p>
                  <p className="text-xs text-gray-400">Max 25MB (OpenAI Whisper limit)</p>
                </div>
              )}
            </div>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
              <strong>How it works:</strong> Your audio is transcribed by OpenAI Whisper, then Claude AI extracts
              action items, decisions, and key points. Optionally listen to the summary via OpenAI TTS.
            </div>

            <button
              onClick={handleTranscribe}
              disabled={!file || loading}
              className="mt-4 w-full bg-blue-600 text-white py-3 rounded-lg font-semibold text-sm
                hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? `⏳ ${loadingMsg}` : "Transcribe Audio →"}
            </button>
          </div>
        )}

        {/* STEP 2: Transcript Review */}
        {step === 2 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Transcript</h2>
                {language && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">Language: {language.toUpperCase()}</span>}
              </div>
              <button onClick={handleReset} className="text-sm text-gray-400 hover:text-gray-600">← Start Over</button>
            </div>

            <textarea
              className="w-full border border-gray-200 rounded-lg p-4 text-sm text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={12}
              value={transcript}
              onChange={e => setTranscript(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">You can edit the transcript before generating notes.</p>

            <button
              onClick={handleGenerateNotes}
              disabled={!transcript.trim() || loading}
              className="mt-4 w-full bg-green-600 text-white py-3 rounded-lg font-semibold text-sm
                hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? `⏳ ${loadingMsg}` : "Generate Meeting Notes →"}
            </button>
          </div>
        )}

        {/* STEP 3: Notes */}
        {step === 3 && notes && (
          <div className="space-y-4">
            {/* Header card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{notes.meeting_title || "Meeting"}</h2>
                  {notes.meeting_date && <p className="text-sm text-gray-500">{notes.meeting_date}</p>}
                </div>
                <div className="flex gap-2">
                  {notes.sentiment && (
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${SENTIMENT_COLOR[notes.sentiment] || "bg-gray-100 text-gray-600"}`}>
                      {notes.sentiment}
                    </span>
                  )}
                  <button onClick={handleReset} className="text-sm text-blue-600 hover:text-blue-800 border border-blue-200 px-3 py-1 rounded-lg">
                    New Meeting
                  </button>
                </div>
              </div>
              <p className="mt-3 text-gray-700 text-sm leading-relaxed">{notes.summary}</p>

              {/* TTS section */}
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm font-semibold text-gray-700 mb-2">Listen to Summary (OpenAI TTS)</p>
                <div className="flex gap-3 items-center flex-wrap">
                  <select
                    value={voice}
                    onChange={e => setVoice(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {voices.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
                  </select>
                  <button
                    onClick={handleTTS}
                    disabled={ttsLoading}
                    className="bg-purple-600 text-white px-4 py-1.5 rounded-lg text-sm font-semibold
                      hover:bg-purple-700 disabled:opacity-50 transition-colors"
                  >
                    {ttsLoading ? "⏳ Generating..." : "▶ Play Summary"}
                  </button>
                  {audioUrl && (
                    <a href={audioUrl} download="meeting_summary.mp3"
                      className="text-sm text-blue-600 hover:underline">
                      Download MP3
                    </a>
                  )}
                </div>
                {audioUrl && (
                  <audio ref={audioRef} src={audioUrl} controls className="mt-3 w-full" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Action Items */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">!</span>
                  Action Items
                </h3>
                {notes.action_items?.length > 0 ? (
                  <div className="space-y-2">
                    {notes.action_items.map((item, i) => (
                      <div key={i} className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <p className="text-sm font-medium text-gray-800">{item.task}</p>
                        <div className="flex gap-3 mt-1 text-xs text-gray-500">
                          <span>Owner: <strong>{item.owner}</strong></span>
                          <span>Due: <strong>{item.due_date}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">No action items identified</p>}
              </div>

              {/* Key Decisions */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold">✓</span>
                  Key Decisions
                </h3>
                {notes.key_decisions?.length > 0 ? (
                  <ul className="space-y-2">
                    {notes.key_decisions.map((d, i) => (
                      <li key={i} className="flex gap-2 text-sm text-gray-700">
                        <span className="text-green-500 mt-0.5">•</span>{d}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-gray-400">No decisions identified</p>}
              </div>

              {/* Discussion Points */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">i</span>
                  Discussion Points
                </h3>
                {notes.discussion_points?.length > 0 ? (
                  <ul className="space-y-2">
                    {notes.discussion_points.map((d, i) => (
                      <li key={i} className="flex gap-2 text-sm text-gray-700">
                        <span className="text-blue-400 mt-0.5">•</span>{d}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-gray-400">No discussion points</p>}
              </div>

              {/* Meta */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-800 mb-3">Meeting Info</h3>
                <div className="space-y-2 text-sm text-gray-700">
                  {notes.attendees?.length > 0 && (
                    <div>
                      <span className="font-medium text-gray-500">Attendees:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {notes.attendees.map((a, i) => (
                          <span key={i} className="bg-gray-100 px-2 py-0.5 rounded text-xs">{a}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div><span className="font-medium text-gray-500">Next Meeting:</span> {notes.next_meeting}</div>
                  {notes.duration_estimate && (
                    <div><span className="font-medium text-gray-500">Est. Duration:</span> {notes.duration_estimate}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Transcript toggle */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <details>
                <summary className="cursor-pointer font-semibold text-gray-700 text-sm">View Full Transcript</summary>
                <pre className="mt-3 text-xs text-gray-600 bg-gray-50 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
                  {transcript}
                </pre>
              </details>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
