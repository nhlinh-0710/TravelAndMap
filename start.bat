@echo off
chcp 65001 >nul
title Travel and Map 2.0 - Full-Stack Launcher
cd /d "%~dp0"
node scripts/start-all.mjs
pause
