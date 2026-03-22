"""
mAIstro Frontend Backend - Proxy to mAIstro Service
Routes prompts to the mAIstro service (port 5000) which handles validation and execution
"""
from fastapi import FastAPI, WebSocket, HTTPException, WebSocketDisconnect, File, UploadFile
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import json
import time
import os
import os
import subprocess
from pathlib import Path
import logging
from dotenv import load_dotenv
import mimetypes
import httpx

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="mAIstro Frontend Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
MAISTRO_SERVICE_URL = os.getenv("DOCKER_MAISTRO_URL", "http://127.0.0.1:8888")
OUTPUT_DIR = Path("./output")
OUTPUT_DIR.mkdir(exist_ok=True)

logger.info(f"🔗 mAIstro Service URL: {MAISTRO_SERVICE_URL}")

class ExecutionRequest(BaseModel):
    prompt: str

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
    
    async def connect(self, session_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        logger.info(f"✅ WebSocket connected: {session_id}")
    
    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
            logger.info(f"❌ WebSocket disconnected: {session_id}")
    
    async def send_message(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            try:
                await self.active_connections[session_id].send_text(json.dumps(message))
            except Exception as e:
                logger.error(f"Error sending message: {e}")

manager = ConnectionManager()

# ==================== API Endpoints ====================

@app.get("/")
async def root():
    return {"status": "mAIstro Frontend Backend Running", "maistro_service": MAISTRO_SERVICE_URL}

@app.post("/api/execute")
async def execute_analysis(request: ExecutionRequest):
    """
    Receive prompt from frontend and send to mAIstro service
    """
    # Use the same sessionId format as frontend (milliseconds since epoch)
    session_id = str(int(time.time() * 1000))
    session_dir = OUTPUT_DIR / session_id
    session_dir.mkdir(exist_ok=True)
    
    logger.info(f"🎯 Received execution request. Session: {session_id}")
    logger.info(f"📝 Prompt: {request.prompt[:100]}...")
    
    # Start background task to process with mAIstro
    asyncio.create_task(process_with_maistro(request.prompt, session_id, session_dir))
    
    return {
        "status": "started",
        "session_id": session_id,
        "message": "Prompt sent to mAIstro service"
    }

@app.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """
    WebSocket for real-time log streaming
    """
    await manager.connect(session_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(session_id)

# ==================== mAIstro Integration ====================

async def process_with_maistro(prompt: str, session_id: str, session_dir: Path):
    """
    Send prompt to mAIstro service (port 5000) for validation and execution
    """
    # Wait for WebSocket to establish connection
    await asyncio.sleep(2.0)
    
    try:
        await manager.send_message(session_id, {
            "type": "log",
            "message": f"📤 Connecting to mAIstro service: {MAISTRO_SERVICE_URL}",
            "timestamp": time.time()
        })
        
        await asyncio.sleep(0.2)
        
        await manager.send_message(session_id, {
            "type": "log",
            "message": f"📝 Processing prompt...",
            "timestamp": time.time()
        })
        
        # Call mAIstro service API (correct endpoint is /execute)
        maistro_url = f"{MAISTRO_SERVICE_URL}/execute"
        
        payload = {
            "prompt": prompt,
            "session_id": session_id
        }
        
        logger.info(f"🔗 Calling mAIstro: {maistro_url}")
        logger.info(f"💬 Payload: {payload}")
        
        # Send request to mAIstro service with streaming using httpx
        async with httpx.AsyncClient(timeout=600.0) as client:
            logger.info(f"🚀 Sending request to {maistro_url}...")
            async with client.stream("POST", maistro_url, json=payload) as response:
                logger.info(f"📡 mAIstro response status: {response.status_code}")
                
                await manager.send_message(session_id, {
                    "type": "log",
                    "message": f"✅ mAIstro service connected (status: {response.status_code})",
                    "timestamp": time.time()
                })
                
                if response.status_code == 200:
                    # Stream the response line by line
                    try:
                        log_count = 0
                        async for line in response.aiter_lines():
                            if line:
                                try:
                                    # Each line is a JSON object
                                    log_entry = json.loads(line)
                                    log_count += 1
                                    
                                    # Check message type
                                    msg_type = log_entry.get('type', 'log')
                                    
                                    if msg_type == 'output_files':
                                        # Forward output files message as-is
                                        await manager.send_message(session_id, log_entry)
                                        logger.info(f"📁 Output files received: {len(log_entry.get('files', []))} files")
                                        
                                        # Copy files from Docker container to session directory
                                        files_list = log_entry.get('files', [])
                                        for file_info in files_list:
                                            file_name = file_info.get('name')
                                            if file_name:
                                                try:
                                                    # Try to copy file from Docker container
                                                    docker_path = f"my_maistro_env2:/app/output/{session_id}/{file_name}"
                                                    local_path = session_dir / file_name
                                                    
                                                    # Create parent directories if needed
                                                    local_path.parent.mkdir(parents=True, exist_ok=True)
                                                    
                                                    # Run docker cp command using subprocess
                                                    result = await asyncio.to_thread(
                                                        subprocess.run,
                                                        ['docker', 'cp', docker_path, str(local_path)],
                                                        capture_output=True,
                                                        text=True,
                                                        timeout=10
                                                    )
                                                    
                                                    if result.returncode == 0:
                                                        logger.info(f"✅ Copied file from Docker: {file_name}")
                                                    else:
                                                        # If Docker copy fails, create placeholder
                                                        logger.warning(f"Docker copy failed for {file_name}, creating placeholder")
                                                        with open(local_path, 'w') as f:
                                                            f.write(f"File: {file_name}\n")
                                                            f.write(f"Session: {session_id}\n")
                                                            f.write(f"Generated at: {time.strftime('%Y-%m-%d %H:%M:%S')}\n")
                                                except Exception as e:
                                                    logger.warning(f"Could not copy file {file_name}: {e}")
                                    
                                    elif msg_type == 'status':
                                        # Forward status message as-is
                                        await manager.send_message(session_id, log_entry)
                                        logger.info(f"📊 Status: {log_entry.get('status', 'unknown')}")
                                    
                                    else:
                                        # Handle log messages
                                        msg = log_entry.get('message', '')
                                        log_type = log_entry.get('log_type', 'info')
                                        agent = log_entry.get('agent', 'mAIstro')
                                        
                                        if msg:
                                            # Format the message nicely
                                            formatted_msg = f"[{agent}] {msg}"
                                            
                                            await manager.send_message(session_id, {
                                                "type": "log",
                                                "message": formatted_msg,
                                                "log_type": log_type,
                                                "timestamp": time.time()
                                            })
                                            
                                            logger.info(f"📝 Log {log_count}: {formatted_msg[:100]}")
                                except json.JSONDecodeError:
                                    # Line is not valid JSON, stream as plain text
                                    line_text = line
                                    await manager.send_message(session_id, {
                                        "type": "log",
                                        "message": f"📊 {line_text}",
                                        "timestamp": time.time()
                                    })
                        
                        # Save response info
                        response_file = session_dir / "execution_complete.json"
                        response_file.write_text(json.dumps({
                            "status": "completed", 
                            "logs_received": log_count,
                            "timestamp": time.time()
                        }, indent=2))
                        
                        logger.info(f"✅ mAIstro execution complete. Total logs: {log_count}")
                        
                        await manager.send_message(session_id, {
                            "type": "status",
                            "status": "completed",
                            "message": f"✅ Analysis completed! Processed {log_count} log entries from mAIstro",
                            "timestamp": time.time()
                        })
                    except Exception as stream_error:
                        logger.error(f"❌ Error streaming response: {str(stream_error)}")
                        await manager.send_message(session_id, {
                            "type": "log",
                            "message": f"❌ Stream error: {str(stream_error)}",
                            "timestamp": time.time()
                        })
                else:
                    # Read error response
                    error_text = await response.aread()
                    error_msg = f"mAIstro service returned {response.status_code}: {error_text.decode()}"
                    logger.error(error_msg)
                    
                    await manager.send_message(session_id, {
                        "type": "log",
                        "message": f"❌ Error: {error_msg}",
                        "timestamp": time.time()
                    })
                    
                    await manager.send_message(session_id, {
                        "type": "status",
                        "status": "error",
                        "message": error_msg,
                        "timestamp": time.time()
                    })
    
    except httpx.ConnectError:
        error_msg = f"❌ Cannot connect to mAIstro service at {MAISTRO_SERVICE_URL}"
        logger.error(error_msg)
        
        await manager.send_message(session_id, {
            "type": "log",
            "message": error_msg,
            "timestamp": time.time()
        })
        
        await manager.send_message(session_id, {
            "type": "log",
            "message": "Make sure Docker containers are running: docker ps",
            "timestamp": time.time()
        })
        
        await manager.send_message(session_id, {
            "type": "status",
            "status": "error",
            "message": "mAIstro service unavailable",
            "timestamp": time.time()
        })
    
    except httpx.TimeoutException:
        error_msg = "❌ mAIstro service timeout (2 minutes exceeded)"
        logger.error(error_msg)
        
        await manager.send_message(session_id, {
            "type": "log",
            "message": error_msg,
            "timestamp": time.time()
        })
        
        await manager.send_message(session_id, {
            "type": "status",
            "status": "error",
            "message": error_msg,
            "timestamp": time.time()
        })
    
    except Exception as e:
        error_msg = f"❌ Error: {str(e)}"
        logger.error(error_msg)
        
        await manager.send_message(session_id, {
            "type": "log",
            "message": error_msg,
            "timestamp": time.time()
        })
        
        await manager.send_message(session_id, {
            "type": "status",
            "status": "error",
            "message": error_msg,
            "timestamp": time.time()
        })

# ==================== File Download Endpoints ====================

@app.get("/api/files/{session_id}")
async def get_session_files(session_id: str):
    """
    Get list of files for a session
    This endpoint scans the session directory for files and returns metadata
    """
    session_dir = OUTPUT_DIR / session_id
    
    if not session_dir.exists():
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found")
    
    files = []
    try:
        # Scan for all files in session directory
        for file_path in session_dir.rglob("*"):
            if file_path.is_file():
                # Get file info
                file_name = file_path.name
                file_size = file_path.stat().st_size
                file_type = file_path.suffix.lower().strip('.')
                
                # Determine file type category
                if file_type in ['csv', 'txt']:
                    type_category = 'csv' if file_type == 'csv' else 'text'
                elif file_type in ['png', 'jpg', 'jpeg', 'gif']:
                    type_category = 'image'
                elif file_type == 'pdf':
                    type_category = 'pdf'
                elif file_type in ['zip', 'tar', 'gz']:
                    type_category = 'archive'
                else:
                    type_category = 'file'
                
                files.append({
                    "name": file_name,
                    "type": type_category,
                    "size": format_file_size(file_size),
                    "path": f"/api/download/{session_id}/{file_name}"
                })
        
        return {"session_id": session_id, "files": files}
    
    except Exception as e:
        logger.error(f"Error listing files: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/download/{session_id}/{filename}")
async def download_file(session_id: str, filename: str):
    """
    Download a file from a session
    """
    # Prevent directory traversal attacks
    if ".." in filename or "/" in filename or "\\" in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    file_path = OUTPUT_DIR / session_id / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail=f"File {filename} not found")
    
    if not file_path.is_file():
        raise HTTPException(status_code=400, detail="Invalid file path")
    
    # Determine MIME type
    mime_type, _ = mimetypes.guess_type(file_path)
    if mime_type is None:
        mime_type = "application/octet-stream"
    
    return FileResponse(
        path=file_path,
        media_type=mime_type,
        filename=filename
    )

@app.get("/api/download-all/{session_id}")
async def download_all_files(session_id: str):
    """
    Create a ZIP file with all session files
    """
    import zipfile
    from io import BytesIO
    
    session_dir = OUTPUT_DIR / session_id
    
    if not session_dir.exists():
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found")
    
    try:
        # Create ZIP file in memory
        zip_buffer = BytesIO()
        
        with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            for file_path in session_dir.rglob("*"):
                if file_path.is_file():
                    arcname = file_path.relative_to(session_dir)
                    zip_file.write(file_path, arcname)
        
        zip_buffer.seek(0)
        
        return StreamingResponse(
            iter([zip_buffer.getvalue()]),
            media_type="application/zip",
            headers={"Content-Disposition": f"attachment; filename=mAIstro_results_{session_id}.zip"}
        )
    
    except Exception as e:
        logger.error(f"Error creating ZIP: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def format_file_size(size_bytes):
    """Format file size to human-readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.1f} TB"

# ==================== Server Startup ====================

if __name__ == "__main__":
    import uvicorn
    import sys
    # Set UTF-8 encoding for Windows
    if sys.stdout.encoding != 'utf-8':
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    
    print("=" * 70)
    print("🚀 mAIstro Frontend Backend")
    print("=" * 70)
    print(f"📡 Frontend Backend: http://0.0.0.0:8000")
    print(f"📡 mAIstro Service: {MAISTRO_SERVICE_URL}")
    print(f"📁 Output Directory: {OUTPUT_DIR}")
    print(f"📖 API Docs: http://localhost:8000/docs")
    print("=" * 70)
    
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")

