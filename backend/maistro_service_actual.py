"""
mAIstro Docker Service - Flask Server
Executes mAIstro multi-agent system and streams logs
"""

from flask import Flask, request, Response
import json, time, sys, os, logging
from pathlib import Path

# ---------------------------
# Logging
# ---------------------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------------------------
# WORKSPACE FIX
# ---------------------------
# Workspace is mounted at /workspace (NOT /app)
sys.path.insert(0, "/workspace")

WORKSPACE_DIR = "/workspace"
OUTPUT_BASE = "/app/output"

os.makedirs(OUTPUT_BASE, exist_ok=True)

app = Flask(__name__)

# ---------------------------
# IMPORT smolagents SAFELY
# ---------------------------
try:
    from smolagents import LiteLLMModel, CodeAgent
except ImportError:
    LiteLLMModel = None
    CodeAgent = None
    logger.error("❌ smolagents not installed inside container")


# ---------------------------
# Utility response helpers
# ---------------------------
def nd(obj):
    """ Return NDJSON line """
    return json.dumps(obj) + "\n"


def send_log(agent, msg, level="info"):
    return nd({
        "type": "log",
        "agent": agent,
        "message": msg,
        "log_type": level,
        "timestamp": time.time()
    })


def send_status(status):
    return nd({"type": "status", "status": status, "timestamp": time.time()})


def send_error(msg):
    return nd({"type": "error", "message": msg, "timestamp": time.time()})


def send_output_files(files):
    return nd({"type": "output_files", "files": files, "timestamp": time.time()})


# ---------------------------
# File Scanner
# ---------------------------
def scan_output(session_id):
    outdir = Path(OUTPUT_BASE) / session_id
    results = []

    if outdir.exists():
        for f in outdir.rglob("*"):
            if f.is_file():
                # Get relative path from session directory
                rel_path = f.relative_to(outdir)
                results.append({
                    "name": str(rel_path).replace("\\", "/"),  # Use forward slashes for consistency
                    "size": f"{f.stat().st_size} B",
                    "type": f.suffix.replace(".", ""),
                    "url": f"/api/download/{session_id}/{rel_path}"
                })
    return results


# ---------------------------
# Build Agents
# ---------------------------
def build_maistro_agents(model_name):

    if LiteLLMModel is None:
        raise RuntimeError("smolagents not installed")

    # Google Gemini Model
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GOOGLE_API_KEY")
    
    # Explicitly set API key for litellm
    os.environ["GEMINI_API_KEY"] = api_key

    model = LiteLLMModel(model_id=model_name, api_key=api_key)

    # Load tools from workspace
    try:
        from mAIstro_tools import get_tools
        tools = get_tools()
        logger.info("✅ Tools loaded successfully")
    except Exception as e:
        logger.warning(f"⚠ No tools loaded: {e}")
        tools = []

    master = CodeAgent(
        tools=tools,
        model=model,
        add_base_tools=True,
        name="mAIstro",
        max_steps=20,
        additional_authorized_imports=[
            'os', 'sys', 'json', 'csv', 'pathlib', 'numpy',
            'pandas', 'matplotlib', 'sklearn', 'requests'
        ]
    )

    return master


# ---------------------------
# Health Endpoint
# ---------------------------
@app.route("/health")
def health():
    return {"status": "healthy", "service": "mAIstro Agents"}


# ---------------------------
# Execute Endpoint
# ---------------------------
@app.route("/execute", methods=["POST"])
def execute():

    data = request.json
    prompt = data.get("prompt", "")
    session_id = data.get("session_id", str(int(time.time() * 1000)))
    model = data.get("model", "gemini/gemini-2.0-flash")

    def run():

        yield send_log("mAIstro", "🔧 Preparing workspace...")
        os.chdir(WORKSPACE_DIR)

        try:
            master = build_maistro_agents(model)
            yield send_log("mAIstro", "✅ Agents initialized")
        except Exception as e:
            yield send_error(str(e))
            return

        # Prepare output directory
        outdir = Path(OUTPUT_BASE) / session_id
        outdir.mkdir(parents=True, exist_ok=True)

        enriched_prompt = f"""{prompt}

IMPORTANT:
All generated files MUST be saved to: {outdir}
"""

        yield send_log("mAIstro", "🚀 Running multi-agent pipeline...")

        try:
            result = master.run(enriched_prompt)
        except Exception as e:
            yield send_error(f"Agent error: {e}")
            return

        # Save raw result
        with open(outdir / "result.txt", "w") as f:
            f.write(str(result))

        files = scan_output(session_id)
        yield send_output_files(files)

        yield send_status("completed")

    return Response(run(), mimetype="application/x-ndjson")


# ---------------------------
# Start Flask App
# ---------------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
