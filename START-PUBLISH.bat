@echo off
title Esayas Portfolio Publisher - Fixed
echo Starting Esayas Portfolio Publisher...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-Esayas-Portfolio.ps1"
echo.
pause
