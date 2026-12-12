@echo off
cd /d "%~dp0"

if not exist "QuizServer.class" (
    javac QuizServer.java
)

start "" /min cmd /c "java QuizServer"
timeout /t 2 /nobreak >nul
start "" "http://localhost:8080"