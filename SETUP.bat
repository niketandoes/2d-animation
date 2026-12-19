@echo off
title 2D Animation Engine — Setup
cd /d "%~dp0"

echo ========================================================
echo   2D ANIMATION ENGINE — HEADLESS SETUP (Windows)
echo ========================================================
echo.

where node >nul 2>nul || (echo [ERROR] Node.js not found. Install Node.js LTS from https://nodejs.org & pause & exit /b 1)
where ffmpeg >nul 2>nul || (echo [ERROR] FFmpeg not found. Install via: winget install Gyan.FFmpeg & pause & exit /b 1)

if not exist ".venv\Scripts\python.exe" (
  echo [1/4] Creating Python 3.12 virtual environment...
  py -3.12 -m venv .venv || python -m venv .venv
)

echo [2/4] Installing PyTorch CUDA (for on-device English GPU TTS)...
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install --only-binary=:all: torch torchaudio --index-url https://download.pytorch.org/whl/cu124

echo [3/4] Installing on-device TTS, audio mixer, and optional Gemini SDK...
.venv\Scripts\python.exe -m pip install -r python\requirements.txt
.venv\Scripts\python.exe -m pip install --no-deps git+https://github.com/huggingface/parler-tts.git

echo [4/4] Installing Remotion renderer...
call npm install
call npx remotion browser ensure

echo.
echo ========================================================
echo   SETUP COMPLETE! Point your AI agent to SKILL.md.
echo ========================================================
pause
