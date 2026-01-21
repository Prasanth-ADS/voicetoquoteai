import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Square, Loader2, Sparkles, Quote, Wand2 } from 'lucide-react'
import AudioVisualizer from './components/AudioVisualizer'
import './App.css'

function App() {
    const [isRecording, setIsRecording] = useState(false)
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
                handleTranscribe(blob)
            }

            mediaRecorderRef.current.start()
            setIsRecording(true)
            setTranscription(null)
            setError(null)
        } catch (err) {
            console.error("Error accessing microphone:", err)
            setError("Could not access microphone. Please check permissions.")
        }
    }

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
        }
    }

    const handleTranscribe = async (blob) => {
        setLoading(true)
        setError(null)

        try {
            const formData = new FormData()
            formData.append('file', blob, 'recording.webm')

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
            setError("Failed to transcribe. Is the backend running?")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="app-container">
            <div className="background-shapes">
                <div className="shape shape-1"></div>
                <div className="shape shape-2"></div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="main-card glass-panel"
            >
                <header>
                    <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="logo-container"
                    >
                        <div className="icon-bg">
                            <Wand2 size={28} color="white" />
                        </div>
                        <h1>Voice<span className="gradient-text">Quote</span> AI</h1>
                    </motion.div>
                    <p className="subtitle">Turn speech into memorable quotes instantly</p>
                </header>

                <div className="recorder-section">
                    <div className="visualizer-container">
                        <AudioVisualizer isRecording={isRecording} />
                        <motion.p
                            animate={{ opacity: isRecording ? 1 : 0.5 }}
                            className="status-text"
                        >
                            {loading ? "Processing..." : isRecording ? "Listening..." : "Tap to speak"}
                        </motion.p>
                    </div>

                    <motion.button
                        className={`mic-button ${isRecording ? 'recording' : ''} ${loading ? 'loading' : ''}`}
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={loading}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        {loading ? (
                            <Loader2 className="spin-icon" size={32} />
                        ) : isRecording ? (
                            <Square fill="currentColor" size={28} />
                        ) : (
                            <Mic size={32} />
                        )}
                    </motion.button>
                </div>

                <AnimatePresence mode="wait">
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="error-message"
                        >
                            {error}
                        </motion.div>
                    )}

                    {transcription && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="result-card glass-panel-inner"
                        >
                            <label className="result-label"><Quote size={14} /> Generated Quote</label>
                            <p className="transcript-text">"{transcription.transcript}"</p>

                            <div className="meta-data">
                                <span className="tag">
                                    <Sparkles size={12} />
                                    {(transcription.confidence * 100).toFixed(0)}% Match
                                </span>
                                {transcription.language && (
                                    <span className="tag language-tag">
                                        {transcription.language.toUpperCase()}
                                    </span>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    )
}

export default App
