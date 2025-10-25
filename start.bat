@echo off
echo Starting Resume Parser Application...
echo.

echo Installing dependencies...
call npm run install:all

echo.
echo Starting both frontend and backend servers...
call npm run dev:full

pause
