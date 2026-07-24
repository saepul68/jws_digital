@echo off
title Kiosk Jadwal Shalat - Starting...
cd /d "%~dp0"

echo =====================================================
echo   KIOSK JADWAL SHALAT - LAUNCHER
echo =====================================================
echo.

:: Jalankan server PowerShell di background
start "" /B powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0server.ps1"

echo Server sedang dimulai...
timeout /t 2 /nobreak > nul

:: Buka browser
echo Membuka browser...
start "" "http://localhost:8000"

echo.
echo Aplikasi telah berjalan di: http://localhost:8000
echo.
echo Tekan tombol apapun untuk menutup jendela ini...
echo (Server tetap berjalan di background)
pause > nul
