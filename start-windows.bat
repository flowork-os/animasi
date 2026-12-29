@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

set "REBUILD=0"
if /I "%~1"=="--rebuild" set "REBUILD=1"

echo === FLOW-ANIMATION Desktop Launcher (Windows) ===

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang.
  echo Unduh Node.js LTS ^(v18+^) di https://nodejs.org lalu jalankan ulang start-windows.bat
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Memasang dependensi ^(npm install^)...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

echo [2/3] Memindai plugin ^& folder musik ^(public\music\^)...
node scripts\sync-plugins.mjs
node scripts\sync-music.mjs

if "%REBUILD%"=="1" (
  echo [3/3] Membangun ulang versi produksi ^(npm run build^)...
  call npm run build
  if errorlevel 1 (
    pause
    exit /b 1
  )
) else if not exist "dist\index.html" (
  echo [3/3] Membangun versi produksi ^(npm run build^)...
  call npm run build
  if errorlevel 1 (
    pause
    exit /b 1
  )
) else (
  echo [3/3] Menggunakan build dist\ yang sudah ada ^(jalankan dengan --rebuild jika kode diubah^).
)

node scripts\desktop-server.mjs --open
pause
