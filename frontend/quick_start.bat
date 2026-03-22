@echo off
REM Quick Start Script for mAIstro
REM This script helps you set up and run the complete mAIstro system

setlocal enabledelayedexpansion

:menu
cls
echo.
echo ========================================================
echo             mAIstro Quick Start Setup
echo ========================================================
echo.
echo Select what you want to do:
echo.
echo 1. Setup Docker Container (mAIstro Agents)
echo 2. Setup Backend (FastAPI Server)
echo 3. Setup Frontend (React UI)
echo 4. Run All Services
echo 5. Check Health Status
echo 6. Stop All Services
echo 7. View Documentation
echo 8. Exit
echo.

set /p choice="Enter your choice (1-8): "

if "%choice%"=="1" goto setup_docker
if "%choice%"=="2" goto setup_backend
if "%choice%"=="3" goto setup_frontend
if "%choice%"=="4" goto run_all
if "%choice%"=="5" goto health_check
if "%choice%"=="6" goto stop_services
if "%choice%"=="7" goto docs
if "%choice%"=="8" goto end

echo Invalid choice. Please try again.
pause
goto menu

:setup_docker
cls
echo.
echo ========================================================
echo Setting up Docker Container...
echo ========================================================
echo.
cd docker_maistro
echo Checking if .env file exists...
if not exist .env (
    echo Creating .env file from template...
    copy .env.example .env
    echo.
    echo IMPORTANT: Edit .env and add your OPENAI_API_KEY
    echo Then run this script again.
    echo.
    pause
    exit /b
)
echo.
echo Building Docker image...
docker-compose build
echo.
echo Starting Docker container...
docker-compose up -d
echo.
echo Docker container started!
echo Check status with: docker-compose ps
echo View logs with: docker-compose logs -f
echo.
pause
cd ..
goto menu

:setup_backend
cls
echo.
echo ========================================================
echo Setting up Backend (FastAPI)...
echo ========================================================
echo.
cd python_backend
echo.
echo Creating virtual environment...
python -m venv venv
echo.
echo Activating virtual environment...
call venv\Scripts\activate.bat
echo.
echo Installing dependencies...
pip install -r requirements.txt
echo.
echo Backend setup complete!
echo To run backend:
echo   1. Navigate to python_backend folder
echo   2. Run: venv\Scripts\activate.bat
echo   3. Run: python main.py
echo.
pause
cd ..
goto menu

:setup_frontend
cls
echo.
echo ========================================================
echo Setting up Frontend (React)...
echo ========================================================
echo.
cd frontend
echo.
echo Checking if .env file exists...
if not exist .env (
    echo Creating .env file...
    echo REACT_APP_BACKEND_URL=http://localhost:8000 > .env
)
echo.
echo Installing npm dependencies...
call npm install
echo.
echo Frontend setup complete!
echo To run frontend:
echo   1. Navigate to frontend folder
echo   2. Run: npm start
echo   3. Opens at http://localhost:3000
echo.
pause
cd ..
goto menu

:run_all
cls
echo.
echo ========================================================
echo Starting All Services
echo ========================================================
echo.
echo This will open 3 new terminal windows:
echo   1. Docker Container (Port 5000)
echo   2. Backend Server (Port 8000)
echo   3. Frontend Server (Port 3000)
echo.
echo Prerequisites:
echo   - Docker .env file must have OPENAI_API_KEY
echo   - Backend .env file must have DOCKER_MAISTRO_URL
echo.
pause
echo.
echo Starting Docker Container...
start "Docker mAIstro" cmd /k "cd docker_maistro && docker-compose up"
timeout /t 5

echo Starting Backend Server...
start "Backend FastAPI" cmd /k "cd python_backend && venv\Scripts\activate.bat && python main.py"
timeout /t 3

echo Starting Frontend Server...
start "Frontend React" cmd /k "cd frontend && npm start"

echo.
echo All services starting...
echo.
echo Opening http://localhost:5173 in browser...
timeout /t 3
start http://localhost:5173
echo.
pause
goto menu

:health_check
cls
echo.
echo ========================================================
echo Checking System Health
echo ========================================================
echo.

echo [1/3] Checking Docker Container...
curl http://localhost:5000/health
if errorlevel 1 (
    echo   ❌ Docker container not responding
) else (
    echo   ✅ Docker container is healthy
)
echo.

echo [2/3] Checking Backend Server...
curl http://localhost:8000/health
if errorlevel 1 (
    echo   ❌ Backend server not responding
) else (
    echo   ✅ Backend server is healthy
)
echo.

echo [3/3] Checking Frontend...
curl http://localhost:5173
if errorlevel 1 (
    echo   ❌ Frontend not responding
) else (
    echo   ✅ Frontend is running
)
echo.
pause
goto menu

:stop_services
cls
echo.
echo ========================================================
echo Stopping All Services
echo ========================================================
echo.

echo Stopping Docker container...
cd docker_maistro
docker-compose down
cd ..
echo   ✅ Docker stopped

echo.
echo Note: Backend and Frontend are running in separate terminal windows.
echo Close those windows manually or use Ctrl+C.
echo.
pause
goto menu

:docs
cls
echo.
echo ========================================================
echo mAIstro Documentation
echo ========================================================
echo.
echo Opening documentation files...
echo.
echo 1. Integration Guide (INTEGRATION_GUIDE.md)
echo    - System architecture
echo    - API specifications
echo    - Data flow
echo.
echo 2. Setup Guide (SETUP_GUIDE.md)
echo    - Step-by-step setup
echo    - Troubleshooting
echo    - Production deployment
echo.
echo Opening files in default text editor...
start INTEGRATION_GUIDE.md
timeout /t 1
start SETUP_GUIDE.md
echo.
pause
goto menu

:end
echo.
echo Goodbye!
echo.
