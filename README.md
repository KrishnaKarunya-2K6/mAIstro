# mAIstro - AI-Powered Medical Image Analysis Platform

A full-stack application for medical image analysis using AI agents, featuring a React frontend and Python backend with FastAPI and Flask.

## 🚀 Quick Start with Docker

### Prerequisites

- Docker Desktop installed and running
- Docker Compose v2.0 or higher
- At least 4GB RAM available for Docker
- API keys for:
  - OpenAI API
  - Google Gemini API
  - (Optional) Anthropic API

### Setup Instructions

1. **Clone or navigate to the project directory**
   ```bash
   cd c:\Users\eshwa\OneDrive\Desktop\mAIstro_main
   ```

2. **Configure environment variables**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env and add your API keys
   # IMPORTANT: Update WORKSPACE_PATH to your actual workspace directory
   ```

3. **Create workspace directory** (if it doesn't exist)
   ```bash
   # Windows (PowerShell)
   mkdir C:\Users\YourUsername\mAIstro_workspace
   
   # Or update WORKSPACE_PATH in .env to point to an existing directory
   ```

4. **Build and start the containers**
   ```bash
   docker-compose up -d --build
   ```

5. **Access the application**
   - Frontend UI: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Verify Installation

```bash
# Check if containers are running
docker-compose ps

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

## 🏗️ Architecture

The application uses a **2-container architecture**:

```
┌─────────────────────────────────────────────┐
│  Container 1: Frontend (Port 3000)          │
│  ├── Nginx (Reverse Proxy)                  │
│  └── React SPA (Built with Vite)            │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Container 2: Backend (Ports 8000, 5000)    │
│  ├── FastAPI Proxy (Port 8000)              │
│  ├── Flask mAIstro Service (Port 5000)      │
│  └── Managed by Supervisord                 │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Volumes                                     │
│  ├── Workspace: Your data directory         │
│  └── Output: Generated results              │
└─────────────────────────────────────────────┘
```

### Services

- **Frontend**: Nginx serving the React app with API proxying
- **Backend**: Combined FastAPI + Flask service managed by supervisord
  - FastAPI (port 8000): Handles frontend requests and proxies to Flask
  - Flask (port 5000): Executes mAIstro AI agents

## 📋 Common Commands

### Start Services
```bash
# Start in background
docker-compose up -d

# Start with logs visible
docker-compose up

# Rebuild and start
docker-compose up -d --build
```

### Stop Services
```bash
# Stop containers
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# Last 100 lines
docker-compose logs --tail=100
```

### Access Container Shell
```bash
# Backend container
docker-compose exec backend bash

# Frontend container
docker-compose exec frontend sh
```

### Restart Services
```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart backend
```

## 🔧 Configuration

### Environment Variables

Edit `.env` file to configure:

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | OpenAI API key | Yes |
| `GOOGLE_API_KEY` | Google Gemini API key | Yes |
| `ANTHROPIC_API_KEY` | Anthropic API key | No |
| `WORKSPACE_PATH` | Path to workspace directory | Yes |

### Workspace Path

The `WORKSPACE_PATH` must point to a directory containing your mAIstro tools and data:
- Should contain `mAIstro_tools.py` if you have custom tools
- Will be mounted as `/workspace` in the backend container
- Make sure the path is accessible to Docker

### Output Directory

Generated files are saved to `./frontend/python_backend/output` and organized by session ID.

## 🐛 Troubleshooting

### Containers won't start
```bash
# Check logs for errors
docker-compose logs

# Verify .env file is configured
cat .env

# Check if ports are already in use
docker-compose down
```

### API keys not working
- Verify keys are set in `.env` file
- Ensure no spaces around the `=` sign
- Restart containers after updating `.env`:
  ```bash
  docker-compose down
  docker-compose up -d
  ```

### Workspace mount issues
- Ensure `WORKSPACE_PATH` in `.env` points to an existing directory
- On Windows, use forward slashes: `C:/Users/...`
- Verify Docker has permission to access the directory

### Frontend can't connect to backend
- Check if backend container is healthy:
  ```bash
  docker-compose ps
  ```
- View backend logs:
  ```bash
  docker-compose logs backend
  ```

### Clear everything and start fresh
```bash
# Stop and remove containers, networks, and volumes
docker-compose down -v

# Remove images (optional)
docker-compose down --rmi all

# Rebuild from scratch
docker-compose up -d --build
```

## 📁 Project Structure

```
mAIstro_main/
├── backend/                      # Original backend code
│   └── mAIstro_tools.py         # AI agent tools
├── frontend/
│   ├── frontend/                # React application
│   │   ├── src/                # React source code
│   │   ├── Dockerfile          # Frontend container config
│   │   └── nginx.conf          # Nginx configuration
│   ├── python_backend/         # FastAPI proxy service
│   │   ├── main.py            # FastAPI application
│   │   └── output/            # Generated results
│   └── docker_maistro/        # Flask mAIstro service
│       └── maistro_service.py # Flask application
├── backend.Dockerfile          # Backend container config
├── supervisord.conf           # Process manager config
├── docker-compose.yml         # Docker orchestration
├── .env.example              # Environment template
└── README.md                 # This file
```

## 🔄 Development vs Production

### Development Mode (Current Setup)
- Built React app served by Nginx
- Both containers run in Docker
- Hot reload not available (requires rebuild)

### For Development with Hot Reload
If you want to develop with hot reload:
1. Keep backend in Docker: `docker-compose up backend`
2. Run frontend locally: `cd frontend/frontend && npm run dev`
3. Update `frontend/.env` to point to `http://localhost:8000`

## 📝 Additional Notes

- The backend container runs both FastAPI and Flask using supervisord
- Nginx proxies `/api/*` and `/ws/*` requests to the backend
- WebSocket connections for real-time log streaming are supported
- Output files persist in `frontend/python_backend/output`

## 🆘 Support

For issues or questions:
1. Check the logs: `docker-compose logs -f`
2. Verify configuration in `.env`
3. Ensure Docker Desktop is running
4. Check that required ports (3000, 8000) are not in use

---

**Built with**: React, FastAPI, Flask, Nginx, Docker, and supervised by supervisord ⚡
