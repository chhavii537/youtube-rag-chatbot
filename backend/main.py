import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# Import our RAG functions
from rag_pipeline import load_video, ask_question

# Create the FastAPI app
app = FastAPI(title="YouTube RAG Chatbot")

# CORS allows the Chrome extension to talk to this server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # allow all origins (fine for local dev)
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Define what data the API expects ---

class LoadRequest(BaseModel):
    video_id: str               # e.g. "dQw4w9WgXcQ"

class AskRequest(BaseModel):
    video_id: str
    question: str               # e.g. "What is this video about?"


# --- API Endpoints ---

@app.get("/")
def home():
    return {"message": "YouTube RAG Chatbot is running!"}


@app.post("/load")
def load(req: LoadRequest):
    try:
        load_video(req.video_id)
        return {"status": "success", "message": f"Video {req.video_id} loaded!"}
    except Exception as e:
        # This now prints the FULL real error in the response
        import traceback
        error_detail = traceback.format_exc()
        print(error_detail)  # prints to terminal
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/ask")
def ask(req: AskRequest):
    """Ask a question about a loaded video"""
    try:
        answer = ask_question(req.video_id, req.question)
        return {"answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))