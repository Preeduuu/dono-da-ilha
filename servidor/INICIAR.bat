@echo off
chcp 65001 >nul
title Dono da Ilha - servidor
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Falta o Node.js neste PC.
  echo  Baixe a versao LTS em https://nodejs.org , instale e abra este arquivo de novo.
  echo.
  start https://nodejs.org
  pause
  exit /b
)

if not exist cloudflared.exe (
  echo.
  echo  Baixando o cloudflared ^(so na primeira vez, uns 60 MB^)...
  curl -L -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
  if errorlevel 1 (
    echo  Nao consegui baixar. Da pra jogar so no mesmo Wi-Fi.
    del cloudflared.exe >nul 2>nul
  )
)

echo.
echo  Ligando o servidor... o link para os amigos aparece em alguns segundos.
echo.
node server.js
pause
