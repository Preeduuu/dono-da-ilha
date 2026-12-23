@echo off
chcp 65001 >nul
cd /d "%~dp0.."
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e tente de novo.& pause & exit /b 1)
node postar\montar.js
pause
