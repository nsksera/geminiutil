# muse-deck

Muse（https://muse.ai）を **1つのウィンドウの中に横並び3ペイン** で表示する、小さなデスクトップアプリ（Electron製）です。
メインチャット・サイドチャット・スペースを、別々のブラウザウィンドウにせず一枚のウィンドウで見渡すために作りました。

## できること

- 3ペインそれぞれに muse.ai のページを表示（初期値は3ペインともトップ）
- ペインの境界（グレーの帯）をドラッグして幅を変更。比率は自動で保存され、次回起動時に復元されます
- ログイン状態は保持されます（アプリ専用の保存領域を使うため、再起動しても再ログイン不要）
- muse.ai 以外のドメインへのリンクは、既定のブラウザで開きます
- 操作:
  - ペインを右クリック →「再読み込み」
  - `Ctrl+R` … クリック中のペインを再読み込み
  - `Ctrl+Shift+R` … 全ペインを再読み込み
  - 右クリックメニューには「このペインのURLをconfig.json用にコピー」もあります

## Windowsでの取得・起動

GitHub から取得します（要 Git）:

```bat
git clone https://github.com/nsksera/muse-deck.git
cd muse-deck
```

### 方法A: start.bat で起動（Node.js が必要）

1. Node.js LTS を入れておく（https://nodejs.org）
2. `start.bat` をダブルクリック
   - 初回だけ依存パッケージのインストール（数分）が自動で走ります
   - 2回目以降はそのままアプリが起動します

### 方法B: ビルド済み zip（配布物がある場合）

`muse-deck-0.1.0-win.zip` を展開し、中の `muse-deck.exe` を実行します。Node.js は不要です。
（zip は `npm run dist` で再生成できます。要 Node.js）

## ペインのURLを変える（config.json）

各ペインに最初から特定のチャットやスペースを開かせたい場合は、設定ファイルを編集します。

設定ファイルの場所（Windows）:

```
%APPDATA%\muse-deck\config.json
```

アプリを一度起動すると自動で作られます。アプリを終了してから編集し、再起動すると反映されます。

```json
{
  "panes": [
    { "url": "https://muse.ai" },
    { "url": "https://muse.ai" },
    { "url": "https://muse.ai" }
  ],
  "ratios": [1, 1, 1],
  "window": { "width": 1600, "height": 900 }
}
```

- `panes` … 左から順に各ペインの初期URL。開きたいチャット／スペースのURLに書き換えます
  - URLの調べ方: ペインで目的のページを開き、右クリック →「このペインのURLをconfig.json用にコピー」
- `ratios` … ペイン幅の比率（通常はドラッグ操作で自動保存されるので手編集不要）
- `window` … ウィンドウサイズ（自動保存されます）

## 既知の制限

- muse.ai のログイン画面や一部機能が、アプリ内蔵ブラウザ（Chromium）で通常のChromeと全く同じに動くかは未検証です。問題があれば通常のブラウザ併用を検討してください
- ペイン数は3固定です（MVP）
- 外部ドメインの扱い: リンクや画面遷移が muse.ai 以外の場合は既定ブラウザで開きます。ただしログインに使う認証ドメイン（Google / Apple のサインイン）はペイン内で開けるようにしています

## アンインストール（v0.1.3〜）

配布 zip に `uninstall.bat` を同梱しています（exe と同じフォルダに入ります）。

- 実行すると確認のうえで `%APPDATA%\muse-deck`（設定・ログイン状態・キャッシュ）を削除します
- 続けてアプリ本体（bat のあるフォルダごと）の削除も選べます
- muse-deck が起動中の場合は終了を促して止まります
- bat は Shift_JIS で書かれているため、この GitHub フォルダには含めていません（配布 zip にのみ同梱）

## アイコンについて（v0.1.2〜）

- 原画は `icon.png`、Windows 用に複数サイズを収めた `icon.ico` を同梱しています（この2ファイルはバイナリのため GitHub のこのフォルダには入っていません。配布 zip には含まれます）
- ウィンドウ／タスクバーのアイコンは `main.js` の `BrowserWindow` の `icon` 指定（icon.png）で表示されます
- **exe 本体のアイコン**は注意点があります: electron-builder の exe 書き換え（signAndEditExecutable）には Linux 上だと wine が必要で使えないため、ビルド後に LIEF（Python）で exe の RT_ICON / RT_GROUP_ICON リソースを icon.ico のフレームに差し替えてから zip し直しています。差し替え済みかどうかは、exe 内に 256px フレームの PNG バイト列が含まれるかで検証できます

## 開発メモ

- 構成: `main.js`（ウィンドウ・ペイン配置・設定・メニュー）、`preload.js`、`index.html` + `renderer.js`（ドラッグ用ハンドルの表示と操作）
- ペインは Electron 標準の `WebContentsView` を使用。ネイティブビュー向けの分割ライブラリは見当たらなかったため、配置計算は最小限の自前実装です（ドラッグ位置 → 比率 → 各ビューの bounds 反映）
