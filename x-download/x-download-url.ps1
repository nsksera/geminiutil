param(
    [string]$Raw = "",
    [switch]$NoPause
)

$Tools   = "C:\Users\user\Videos\yt-dlp"
$Dest    = "C:\Users\user\Downloads\x-media"
$Cookies = Join-Path $Tools "cookies.txt"

function Wait-Close {
    if (-not $NoPause -and $env:XDOWNLOAD_NO_PAUSE -ne "1") {
        Read-Host "Enterキーで閉じます" | Out-Null
    }
}

# --- 受け取ったURLを取り出す ---
$url = $Raw.Trim()
if ($url -match '[?&]url=([^&]+)') {
    $url = [System.Uri]::UnescapeDataString($Matches[1])
} elseif ($url -like 'xdownload:*') {
    $url = $url.Substring('xdownload:'.Length).TrimStart('/')
    if ($url -like 'download*') { $url = "" }
}

# --- 検証: x.com / twitter.com の投稿URLのみ許可 ---
if ($url -notmatch '^https://(www\.)?(x\.com|twitter\.com)/([A-Za-z0-9_]{1,15})/status/(\d+)(\?.*)?$') {
    Write-Host "============================================================"
    Write-Host "このURLは受け付けられませんでした:"
    Write-Host "  $Raw"
    Write-Host ""
    Write-Host "x.com / twitter.com の投稿URL"
    Write-Host "(https://x.com/ユーザー名/status/数字) のみ対応しています。"
    Write-Host "============================================================"
    Wait-Close
    exit 1
}
$user = $Matches[3]
$id   = $Matches[4]
$url  = "https://x.com/$user/status/$id"

if (-not (Test-Path $Dest)) { New-Item -ItemType Directory -Path $Dest | Out-Null }
$before = @(Get-ChildItem $Dest -File -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)

Write-Host "ダウンロードします: $url"
Write-Host ""
Write-Host "[gallery-dl] downloading images/videos..."
$gArgs = @()
if (Test-Path $Cookies) { $gArgs += @("--cookies", $Cookies) }
$gArgs += @("-D", $Dest, $url)
& (Join-Path $Tools "gallery-dl.exe") @gArgs
$ok = ($LASTEXITCODE -eq 0)

if (-not $ok) {
    Write-Host ""
    Write-Host "[yt-dlp] gallery-dl failed, trying video download..."
    $yArgs = @()
    if (Test-Path $Cookies) { $yArgs += @("--cookies", $Cookies) }
    $yArgs += @("-P", $Dest, "-o", "%(uploader)s_%(id)s.%(ext)s", $url)
    & (Join-Path $Tools "yt-dlp.exe") @yArgs
    $ok = ($LASTEXITCODE -eq 0)
}

$after = @(Get-ChildItem $Dest -File -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
$newFiles = @($after | Where-Object { $before -notcontains $_ })

if ($ok -and $newFiles.Count -gt 0) {
    Write-Host ""
    Write-Host "完了しました。Saved to: $Dest"
    foreach ($f in $newFiles) { Write-Host "  $f" }
    Start-Process explorer.exe $Dest
    if (-not $NoPause -and $env:XDOWNLOAD_NO_PAUSE -ne "1") { Start-Sleep -Seconds 3 }
    exit 0
}

Write-Host ""
Write-Host "============================================================"
Write-Host "ダウンロードに失敗しました。"
Write-Host "ログインが必要な投稿の場合、cookies.txt が期限切れの"
Write-Host "可能性があります。次の手順で再エクスポートしてください。"
Write-Host ""
Write-Host "  1. Chromeで x.com を開き、ログイン状態にする"
Write-Host "  2. 拡張機能「Get cookies.txt LOCALLY」を開いて Export"
Write-Host "  3. ダウンロードされた cookies.txt を"
Write-Host "     C:\Users\user\Videos\yt-dlp\ へ移して上書き"
Write-Host "  4. もう一度ブックマークレットを実行"
Write-Host "============================================================"
Wait-Close
exit 1
