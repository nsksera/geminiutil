@echo off
rem ============================================================
rem  muse-deck uninstall (data removal) batch
rem  This file is saved in Shift_JIS.
rem ============================================================
setlocal

rem --- check if muse-deck is running ---
tasklist /FI "IMAGENAME eq muse-deck.exe" 2>nul | find /I "muse-deck.exe" >nul
if not errorlevel 1 (
  echo muse-deck is running. Please quit the app first, then run this again.
  echo muse-deck が起動中です。先にアプリを終了してから実行してください。
  pause
  exit /b 1
)

set "DATA_DIR=%APPDATA%\muse-deck"

echo muse-deck のデータ（設定・ログイン状態・キャッシュ）を削除します。
echo 場所: %DATA_DIR%
echo.
set /p ANS="削除してよろしいですか？ (Y/N): "
if /I not "%ANS%"=="Y" (
  echo 中止しました。
  pause
  exit /b 0
)

if exist "%DATA_DIR%" (
  rmdir /s /q "%DATA_DIR%"
  if exist "%DATA_DIR%" (
    echo 削除に失敗しました。アプリが完全に終了しているか確認してください。
    pause
    exit /b 1
  )
  echo データを削除しました。
) else (
  echo データフォルダは見つかりませんでした（削除済みです）。
)

echo.
set /p ANS2="アプリ本体（このフォルダ）も削除しますか？ (Y/N): "
if /I "%ANS2%"=="Y" (
  set "TMPBAT=%TEMP%\muse-deck-remove.bat"
  > "%TMPBAT%" echo @echo off
  >>"%TMPBAT%" echo timeout /t 3 /nobreak ^>nul
  >>"%TMPBAT%" echo rmdir /s /q "%~dp0"
  >>"%TMPBAT%" echo del "%%~f0"
  echo このウィンドウを閉じたあと、フォルダごと削除します。
  start "" /min "%TMPBAT%"
  exit /b 0
)

echo アプリ本体は残しました。不要ならこのフォルダを手動で削除してください。
pause
exit /b 0
