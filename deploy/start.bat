@echo off
title 活动预约系统
cd /d "%~dp0server"
echo Starting Event Reservation System...
echo.
echo Frontend: http://localhost:3001
echo API:      http://localhost:3001/api
echo Admin:    admin@example.com / admin123
echo.
node --import tsx src/index.ts
pause
