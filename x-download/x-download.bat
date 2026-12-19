@echo off
chcp 932 >nul
setlocal EnableDelayedExpansion
set "TOOLS=C:\Users\user\Videos\yt-dlp"
set "DEST=C:\Users\user\Downloads\x-media"
set "COOKIES=%TOOLS%\cookies.txt"
if not exist "%DEST%" mkdir "%DEST%"
set /a SUCCESS=0
set /a FAILCOUNT=0
echo URLを貼ってEnter。空Enterで終了します。複数件を連続で処理できます。
:loop
set "URL="
set /p "URL=> "
if not defined URL goto :summary
set "URL=%URL: =%"
if "%URL%"=="" goto :summary
echo.
echo [gallery-dl] downloading images/videos...
if exist "%COOKIES%" (
  "%TOOLS%\gallery-dl.exe" --cookies "%COOKIES%" -D "%DEST%" "%URL%" <nul
) else (
  "%TOOLS%\gallery-dl.exe" -D "%DEST%" "%URL%" <nul
)
if not errorlevel 1 goto :ok
echo.
echo [yt-dlp] gallery-dl failed, trying video download...
if exist "%COOKIES%" (
  "%TOOLS%\yt-dlp.exe" --cookies "%COOKIES%" -P "%DEST%" -o "%%(uploader)s_%%(id)s.%%(ext)s" "%URL%" <nul
) else (
  "%TOOLS%\yt-dlp.exe" -P "%DEST%" -o "%%(uploader)s_%%(id)s.%%(ext)s" "%URL%" <nul
)
if not errorlevel 1 goto :ok
set /a FAILCOUNT+=1
set "FAIL_!FAILCOUNT!=%URL%"
echo.
echo 失敗しました。次のURLへ進みます: !URL!
goto :loop
:ok
set /a SUCCESS+=1
echo.
echo 成功しました（!SUCCESS!件目）。Saved to: %DEST%
goto :loop
:summary
echo.
echo ============================================================
echo 完了: 成功 !SUCCESS! 件 / 失敗 !FAILCOUNT! 件
if !FAILCOUNT! gtr 0 (
  echo.
  echo 失敗したURL:
  for /L %%i in (1,1,!FAILCOUNT!) do echo   !FAIL_%%i!
  echo.
  echo ログインが必要な投稿の場合、cookies.txt が期限切れの
  echo 可能性があります。次の手順で再エクスポートしてください。
  echo.
  echo   1. Chromeで x.com を開き、ログイン状態にする
  echo   2. 拡張機能「Get cookies.txt LOCALLY」を開いて Export
  echo   3. ダウンロードされた cookies.txt を
  echo      C:\Users\user\Videos\yt-dlp\ へ移して上書き
  echo   4. もう一度 x-download を実行
)
echo ============================================================
if !SUCCESS! gtr 0 explorer "%DEST%"
pause
