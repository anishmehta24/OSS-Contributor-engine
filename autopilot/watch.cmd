@echo off
rem Double-click to follow everything the autopilot does, live. Close the window to stop.
title oss-autopilot activity
if not exist "%~dp0data\logs\activity.log" type nul > "%~dp0data\logs\activity.log"
powershell -NoProfile -NoExit -Command "Get-Content '%~dp0data\logs\activity.log' -Wait -Tail 60 -Encoding UTF8"
