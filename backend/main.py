import os
from dotenv import load_dotenv
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from deepgram import (
    DeepgramClient,
    PrerecordedOptions,
    FileSource,
)
import traceback
import google.generativeai as genai
from pydantic import BaseModel
from typing import Optional

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(title="VoiceQuote AI API", description="Voice-to-text API using Deepgram")

# Configure CORS
origins = [
    "http://localhost:5173",  # Vite default
    "http://127.0.0.1:5173",
    "*", # Allow all for simplicity in development
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Deepgram Client
try:
    DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
    if not DEEPGRAM_API_KEY:
        print("WARNING: DEEPGRAM_API_KEY not found in environment variables.")
    deepgram = DeepgramClient(DEEPGRAM_API_KEY)
except Exception as e:
    print(f"Error initializing Deepgram: {e}")

# Initialize Gemini
try:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    if not GEMINI_API_KEY:
        print("WARNING: GEMINI_API_KEY not found in environment variables.")
    else:
        genai.configure(api_key=GEMINI_API_KEY)
except Exception as e:
    print(f"Error initializing Gemini: {e}")

class ExtractRequest(BaseModel):
    transcript: str

class ExtractResponse(BaseModel):
    client_name: Optional[str] = None
    service_description: Optional[str] = None
    items_or_scope: Optional[str] = None
    price_amount: Optional[str] = None # Keeping strict on types from LLM might be tricky, allow str/float but model as Optional[str] or simple dict
    currency: Optional[str] = None
    advance_percentage: Optional[str] = None
    delivery_timeline: Optional[str] = None
    revisions_or_terms: Optional[str] = None

@app.get("/")
def read_root():
    return {"message": "VoiceQuote AI Backend is running"}

@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Endpoint to transcribe uploaded audio file using Deepgram.
    """
    try:
        # Read the file content
        content = await file.read()
        
        # Prepare the source for Deepgram
        payload: FileSource = {
            "buffer": content,
        }

        # Configure Deepgram options
        # We use 'nova-2' for high accuracy and speed
        # 'smart_format=true' improves punctuation and formatting
        options = PrerecordedOptions(
            model="nova-2",
            smart_format=True,
        )

        # Call Deepgram API
        response = deepgram.listen.prerecorded.v("1").transcribe_file(payload, options)
        
        # Extract the transcript confidence and language
        # Deepgram response structure drill-down
        # Deepgram SDK v3 returns an object, access attributes directly
        result = response.results.channels[0].alternatives[0]
        transcript = result.transcript
        confidence = result.confidence
        
        # There might be a language detection feature if enabled, 
        # but for now we default to what was processed or if we enabled detect_language=True
        # Let's return what we have.
        
        return JSONResponse(content={
            "transcript": transcript,
            "confidence": confidence,
            # "language": "en-US" # Default or detected
        })

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/extract-details")
async def extract_details(request: ExtractRequest):
    """
    Extracts structured business information from a transcript using Google Gemini.
    """
    try:
        if not GEMINI_API_KEY:
             raise HTTPException(status_code=503, detail="Gemini API Key not configured")

        model = genai.GenerativeModel('gemini-pro')
        
        prompt = f"""
        Extract the following business details from the text below and return ONLY a valid JSON object.
        Do not include markdown formatting (like ```json ... ```), just the raw JSON string.
        If a field is missing, set it to null.

        Fields to extract:
        - client_name
        - service_description
        - items_or_scope
        - price_amount (number or string)
        - currency
        - advance_percentage
        - delivery_timeline
        - revisions_or_terms

        Transcript:
        "{request.transcript}"
        """

        response = model.generate_content(prompt)
        
        # Clean response text just in case
        cleaned_text = response.text.strip()
        if cleaned_text.startswith("```json"):
            cleaned_text = cleaned_text[7:]
        if cleaned_text.startswith("```"):
            cleaned_text = cleaned_text[3:]
        if cleaned_text.endswith("```"):
            cleaned_text = cleaned_text[:-3]
            
        import json
        data = json.loads(cleaned_text)
        
        return JSONResponse(content=data)

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
