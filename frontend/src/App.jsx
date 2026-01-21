import { useState, useRef } from 'react'
import './App.css'

function App() {
    const [isRecording, setIsRecording] = useState(false)
    const [audioBlob, setAudioBlob] = useState(null)
    const [transcription, setTranscription] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const mediaRecorderRef = useRef(null)
    const chunksRef = useRef([])

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            mediaRecorderRef.current = new MediaRecorder(stream)
            chunksRef.current = []

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data)
                }
            }

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
                setAudioBlob(blob)
                // Automatically transcribe after stop
                handleTranscribe(blob)
            }

            mediaRecorderRef.current.start()
            setIsRecording(true)
            setTranscription(null)
            setError(null)
        } catch (err) {
            console.error("Error accessing microphone:", err)
            setError("Could not access microphone. Please ensure permissions are granted.")
        }
    }

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            // Stop all tracks to release microphone
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
        }
    }

    const handleTranscribe = async (blob) => {
        setLoading(true)
        setError(null)

        try {
            const formData = new FormData()
            // File name is required by FastAPI UploadFile, though content matters more
            formData.append('file', blob, 'recording.webm')

            // Assuming backend is running on localhost:8000
            const response = await fetch('http://localhost:8000/transcribe', {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                throw new Error(`Server error: ${response.statusText}`)
            }

            const data = await response.json()
            setTranscription(data)
        } catch (err) {
            console.error("Transcription error:", err)
            setError("Failed to transcribe audio. Is the backend running?")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="container">
            <h1>VoiceQuote AI</h1>

            <div className="recorder-section">
                <button
                    className={`mic-button ${isRecording ? 'recording' : ''}`}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={loading}
                >
                    {isRecording ? (
                        <div className="stop-icon" />
                    ) : (
                        <svg viewBox="0 0 24 24" width="48" height="48" fill="currentColor">
                            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                        </svg>
                    )}
                </button>
                <p className="status-text">
                    {loading ? "Transcribing..." : isRecording ? "Listening..." : "Tap to Speak"}
                </p>
            </div>

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            {transcription && (
                <div className="result-card">
                    <h2>Transcription</h2>
                    <p className="transcript-text">"{transcription.transcript}"</p>
                    <div className="meta-data">
                        <span>Confidence: {(transcription.confidence * 100).toFixed(1)}%</span>
                        {transcription.language && <span>Language: {transcription.language}</span>}
                    </div>
                </div>
            )}
        </div>
    )
}

export default App
