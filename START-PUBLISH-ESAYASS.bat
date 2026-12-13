@echo off
title Esayas Portfolio Publisher
echo ============================================
echo       ESAYAS PORTFOLIO GITHUB PUBLISHER
echo ============================================
echo.
echo Configuring Git author details...
git config --global user.name "ESAYASS"
git config --global user.email "esayasmekonnen0@gmail.com"
if errorlevel 1 (
  echo.
  echo Could not configure Git. Make sure Git for Windows is installed.
  pause
  exit /b 1
)
echo Git name and email configured.
echo.
echo Starting the website publisher...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-Esayas-Portfolio.ps1"
echo.
pause
