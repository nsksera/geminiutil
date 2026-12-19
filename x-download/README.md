# x-download

X（Twitter）の投稿に添付された画像・動画を、PCにダウンロードするための一式。
gallery-dl で画像・動画を取得し、失敗したら yt-dlp で動画取得を試す。
保存したファイルは Telegram の非公開チャンネル等へ「ファイルとして」送る想定。

## ファイル

| ファイル | 役割 |
|---|---|
| `x-download.bat` | URLを貼ってEnter、を繰り返す連続処理バッチ（空Enterで終了） |
| `x-download-url.ps1` | ブックマークレット用プロトコル `xdownload://` の受け口 |
| `x-download-bookmarklet.html` | ブックマークレット登録用ページ |
| `COOKIES.md` | cookies.txt の登録・再エクスポート手順書 |

## 必要物

同じフォルダ（既定では `C:\Users\user\Videos\yt-dlp\`）に置く:

- `yt-dlp.exe` — https://github.com/yt-dlp/yt-dlp/releases
- `gallery-dl.exe` — https://github.com/mikf/gallery-dl/releases
- `cookies.txt` — ログインが必要な投稿（センシティブ設定等）用。作り方は [COOKIES.md](COOKIES.md)
  - **cookies.txt はログイン情報そのもの。リポジトリにコミットしないこと**（`.gitignore` 済み）

保存先は既定で `C:\Users\user\Downloads\x-media\`（無ければ自動作成）。

> パスは作者環境のもの。別の場所に置く場合は、`x-download.bat` の `TOOLS` / `DEST` と
> `x-download-url.ps1` の `$Tools` / `$Dest` を書き換える。

## 使い方1: バッチ（複数件）

1. `x-download.bat` をダブルクリック（ショートカットを作っておくと楽）
2. X投稿のURLを貼ってEnter。ダウンロードが終わると次のURL入力待ちになる
3. 何も貼らずに空Enterで終了。成功・失敗の件数と失敗URL一覧が表示される
4. 成功が1件以上あれば、最後に保存先フォルダが開く

失敗があった場合は、クッキー再エクスポートの手順も画面に表示される。

## 使い方2: ブックマークレット（1クリック）

事前にプロトコルハンドラの登録が必要（下記）。登録後は:

1. `x-download-bookmarklet.html` をChromeで開き、青い「X保存」ボタンをブックマークバーへドラッグ＆ドロップ
2. Xで保存したい投稿を開き、ブックマークバーの「X保存」をクリック
3. 初回だけ「xdownload を開きますか？」の確認が出たら許可する
4. ダウンロードが終わると保存先フォルダが開く

### プロトコルハンドラの登録

PowerShell で以下を実行する（パスは配置場所に合わせる）:

```powershell
$ps1 = "C:\Users\user\Videos\yt-dlp\x-download-url.ps1"
$key = "HKCU:\Software\Classes\xdownload"
New-Item -Path $key -Force | Out-Null
Set-ItemProperty -Path $key -Name "(Default)" -Value "URL:xdownload Protocol"
New-ItemProperty -Path $key -Name "URL Protocol" -Value "" -Force | Out-Null
New-Item -Path "$key\shell\open\command" -Force | Out-Null
Set-ItemProperty -Path "$key\shell\open\command" -Name "(Default)" `
  -Value "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$ps1`" `"%1`""
```

解除する場合は `Remove-Item "HKCU:\Software\Classes\xdownload" -Recurse`。

受け口は x.com / twitter.com の投稿URL
（`https://x.com/ユーザー名/status/数字`）以外を拒否する。

## 注意

- `x-download.bat` は Shift_JIS（chcp 932）+ CRLF。UTF-8で保存し直すと
  cmd.exe が誤解析して壊れるので、編集時は文字コードに注意。
- ログインが必要な投稿は cookies.txt が有効な間だけ取得できる。
  期限切れの症状と対処は [COOKIES.md](COOKIES.md) を参照。
