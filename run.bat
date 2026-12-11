@echo off
REM One-click launcher. Double-click to start the code reviewer.
cd /d "%~dp0"
echo ============================================================
echo   AI Code Reviewer  -  starting server...
echo   Make sure the Ollama app is running.
echo.
echo   Open:  http://localhost:8002
echo   (Keep this window open. Press Ctrl+C to stop.)
echo ============================================================
echo.
start "" http://localhost:8002
".venv\Scripts\python.exe" -m uvicorn api:app --host 127.0.0.1 --port 8002
pause
