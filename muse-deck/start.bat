@echo off
chcp 65001 > nul
cd /d %~dp0
title muse-deck

where node > nul 2>&1
if errorlevel 1 (
  echo Node.js が見つかりません。https://nodejs.org から LTS 版を入れてください。
  pause
  exit /b 1
)

if not exist node_modules (
  echo 初回セットアップ: 依存パッケージをインストールします...
  call npm install
  if errorlevel 1 (
    echo npm install に失敗しました。
    pause
    exit /b 1
  )
)

call npm start
