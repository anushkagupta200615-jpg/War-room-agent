from fastapi import FastAPI, UploadFile, File, BackgroundTasks, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import os
import asyncio
from pydantic import BaseModel
from typing import List, Optional
import json
from dotenv import load_dotenv

load_dotenv()

from agents import run_war_room_attack
from rag import process_document

app = FastAPI(title="War Room Agent API")

# Allow CORS for local frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AttackRequest(BaseModel):
    document_id: str

@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...)):
    """
    Uploads a document (PDF/Markdown), processes it, and stores in Vector DB.
    """
    if not file.filename.endswith(('.pdf', '.md')):
        raise HTTPException(status_code=400, detail="Only .pdf and .md files are supported")
    
    # Save file temporarily
    file_path = f"temp_{file.filename}"
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
        
    try:
        # Process and index document
        doc_id = await process_document(file_path)
        return {"status": "success", "document_id": doc_id, "message": "Document processed and indexed."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)

@app.get("/api/stream-attack/{document_id}")
async def stream_attack(document_id: str):
    """
    Streams the agents' attack thought processes via SSE.
    """
    async def event_generator():
        try:
            # run_war_room_attack should be an async generator
            async for event in run_war_room_attack(document_id):
                # Ensure SSE format: data: <json>\n\n
                yield f"data: {json.dumps(event)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
            
    return StreamingResponse(event_generator(), media_type="text/event-stream")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
