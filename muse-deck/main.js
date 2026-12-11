'use strict';

const { app, BrowserWindow, WebContentsView, Menu, ipcMain, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_NAME = 'muse-deck';
const HOME_URL = 'https://muse.ai';
const DIVIDER_PX = 6; // ペイン間のすき間（この帯がドラッグハンドルになる）
const PANE_COUNT = 3;

// ログイン等の認証フローで遷移しうるドメインはペイン内遷移を許可する。
// それ以外の外部ドメインへの画面遷移・新規ウィンドウは既定ブラウザで開く。
const NAV_ALLOW_SUFFIXES = [
  'muse.ai',
  'meta.com',
  'accounts.google.com',
  'appleid.apple.com',
];

app.setName(APP_NAME);

// ---------------- 設定（userData/config.json） ----------------

function defaultConfig() {
  return {
    panes: Array.from({ length: PANE_COUNT }, () => ({ url: HOME_URL })),
    ratios: Array.from({ length: PANE_COUNT }, () => 1),
    window: { width: 1600, height: 900 },
  };
}

function configPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
  const cfg = defaultConfig();
  try {
    const raw = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
    if (Array.isArray(raw.panes)) {
      raw.panes.slice(0, PANE_COUNT).forEach((p, i) => {
        if (p && typeof p.url === 'string' && p.url) cfg.panes[i].url = p.url;
      });
    }
    if (Array.isArray(raw.ratios) && raw.ratios.length === PANE_COUNT &&
        raw.ratios.every((r) => typeof r === 'number' && r > 0)) {
      cfg.ratios = raw.ratios.slice();
    }
    if (raw.window && raw.window.width > 0 && raw.window.height > 0) {
      cfg.window = { width: raw.window.width, height: raw.window.height };
    }
  } catch (_) {
    // 設定ファイルが無い・壊れている場合は初期値で続行する
  }
  return cfg;
}

let saveTimer = null;
function saveConfig(cfg) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(configPath()), { recursive: true });
      fs.writeFileSync(configPath(), JSON.stringify(cfg, null, 2));
    } catch (err) {
      console.error('config save failed:', err);
    }
  }, 250);
}

// ---------------- 外部リンク判定 ----------------

function isAllowedInPane(url) {
  let host;
  try {
    host = new URL(url).hostname;
  } catch (_) {
    return false;
  }
  return NAV_ALLOW_SUFFIXES.some((s) => host === s || host.endsWith('.' + s));
}

function openExternal(url) {
  shell.openExternal(url).catch((err) => console.error('openExternal failed:', err));
}

// ---------------- メイン処理 ----------------

const config = loadConfig();
let win = null;
const views = [];
let activeView = null;

function layout() {
  if (!win || win.isDestroyed()) return;
  const { width, height } = win.getContentBounds();
  const totalDivider = DIVIDER_PX * (PANE_COUNT - 1);
  const usable = Math.max(0, width - totalDivider);
  const sum = config.ratios.reduce((a, b) => a + b, 0);
  let x = 0;
  views.forEach((view, i) => {
    const w = i === PANE_COUNT - 1 ? width - x : Math.round((usable * config.ratios[i]) / sum);
    view.setBounds({ x, y: 0, width: w, height });
    x += w + DIVIDER_PX;
  });
  // 土台ページ側のハンドル位置も比率に合わせる
  win.webContents.send('deck:ratios', config.ratios);
}

function buildContextMenu(wc) {
  return Menu.buildFromTemplate([
    { label: '戻る', enabled: wc.navigationHistory.canGoBack(),
      click: () => wc.navigationHistory.goBack() },
    { label: '再読み込み', click: () => wc.reload() },
    { label: 'ホーム（muse.ai）に戻る', click: () => wc.loadURL(HOME_URL).catch(() => {}) },
    { type: 'separator' },
    { role: 'copy', label: 'コピー' },
    { role: 'paste', label: '貼り付け' },
    { role: 'selectAll', label: 'すべて選択' },
    { type: 'separator' },
    { label: 'このペインのURLをconfig.json用にコピー', click: () => {
        require('electron').clipboard.writeText(wc.getURL());
      } },
  ]);
}

// ペイン・ポップアップ共通のガード（右クリックメニュー／新規ウィンドウ／画面遷移）
function attachGuards(wc) {
  wc.on('context-menu', () => buildContextMenu(wc).popup());

  // target=_blank などの新規ウィンドウ要求:
  // 許可ドメインは別ウィンドウ（ポップアップ）で開き、ペインの中身は置き換えない。
  // 承認ダイアログ等が window.close() で自分を閉じられるよう、Electron標準の生成に任せる。
  // それ以外は既定ブラウザへ。
  wc.setWindowOpenHandler(({ url }) => {
    if (isAllowedInPane(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 640,
          height: 800,
          autoHideMenuBar: true,
          webPreferences: {
            partition: 'persist:muse',
            contextIsolation: true,
            sandbox: true,
          },
        },
      };
    }
    openExternal(url);
    return { action: 'deny' };
  });

  // ポップアップ側にも同じガードを付ける
  wc.on('did-create-window', (child) => attachGuards(child.webContents));

  // 画面遷移: 許可ドメイン以外へは既定ブラウザで開いて遷移を止める
  wc.on('will-navigate', (event, url) => {
    if (!isAllowedInPane(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });
}

function createPane(index) {
  const view = new WebContentsView({
    webPreferences: {
      partition: 'persist:muse',
      contextIsolation: true,
      sandbox: true,
    },
  });
  const wc = view.webContents;

  wc.on('focus', () => { activeView = view; });
  attachGuards(wc);

  wc.loadURL(config.panes[index].url).catch((err) => console.error('loadURL failed:', err));
  return view;
}

function createWindow() {
  win = new BrowserWindow({
    width: config.window.width,
    height: config.window.height,
    title: APP_NAME,
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
    },
  });

  if (!activeView) activeView = null;
  for (let i = 0; i < PANE_COUNT; i++) {
    const view = createPane(i);
    views.push(view);
    win.contentView.addChildView(view);
  }
  activeView = views[0];

  win.loadFile('index.html');
  win.on('resize', layout);
  win.on('resized', () => {
    const [w, h] = win.getSize();
    config.window = { width: w, height: h };
    saveConfig(config);
  });
  win.webContents.on('did-finish-load', layout);
  layout();
}

// Ctrl+R: アクティブペインの再読み込み（アプリメニュー経由）
function buildAppMenu() {
  const template = [
    {
      label: '表示',
      submenu: [
        {
          label: 'アクティブペインを再読み込み',
          accelerator: 'CmdOrCtrl+R',
          click: () => { if (activeView) activeView.webContents.reload(); },
        },
        {
          label: 'すべてのペインを再読み込み',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => views.forEach((v) => v.webContents.reload()),
        },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全画面表示の切り替え' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// 土台ページ（ハンドル）からの比率変更
ipcMain.on('deck:set-ratios', (_event, ratios) => {
  if (Array.isArray(ratios) && ratios.length === PANE_COUNT &&
      ratios.every((r) => typeof r === 'number' && r > 0.05)) {
    config.ratios = ratios.slice();
    layout();
    saveConfig(config);
  }
});

app.whenReady().then(() => {
  // 初回起動時は設定ファイルを用意しておく（ユーザーが編集して開けるように）
  try {
    if (!fs.existsSync(configPath())) {
      fs.mkdirSync(path.dirname(configPath()), { recursive: true });
      fs.writeFileSync(configPath(), JSON.stringify(config, null, 2));
    }
  } catch (err) {
    console.error('config init failed:', err);
  }
  buildAppMenu();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
