@echo off
title LYTIKKA BISTRO local site
cd /d "%~dp0"
echo.
echo  Opening http://localhost:52460  (keep this window open)
echo  To stop: close this window or press Ctrl+C
echo.
start "" "http://localhost:52460"
npx --yes serve -l 52460
