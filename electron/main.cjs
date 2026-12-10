const { app, BrowserWindow, Menu, ipcMain, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_SCHEME = 'app';
const APP_HOST = 'game';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const OFFLINE_HTML = path.join(DIST_DIR, 'downloads', 'Maldicao-Estudantil-Offline.html');
const ICON_PATH = path.resolve(__dirname, '..', 'public', 'pwa-512x512.png');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let mainWindow = null;

  const resolveDistFile = (requestUrl) => {
    let reqPath = '/';
    try {
      const parsed = new URL(requestUrl);
      reqPath = decodeURIComponent(parsed.pathname || '/');
    } catch {
      reqPath = '/';
    }

    const trimmed = reqPath.replace(/^\/+/, '');
    const candidateRel = trimmed.length === 0 ? 'index.html' : trimmed;
    const resolved = path.resolve(DIST_DIR, candidateRel);

    // Strict path-traversal guard: file must reside inside DIST_DIR
    if (resolved !== DIST_DIR && !resolved.startsWith(DIST_DIR + path.sep)) {
      return null;
    }

    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved;
    }

    // SPA navigation fallback to dist/index.html or bundled standalone offline HTML
    const indexFallback = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexFallback)) {
      return indexFallback;
    }
    if (fs.existsSync(OFFLINE_HTML)) {
      return OFFLINE_HTML;
    }
    return null;
  };

  const registerAppProtocol = () => {
    protocol.handle(APP_SCHEME, (request) => {
      const filePath = resolveDistFile(request.url);
      if (!filePath) {
        return new Response('Not Found', {
          status: 404,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }

      try {
        const ext = path.extname(filePath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        const data = fs.readFileSync(filePath);
        return new Response(data, {
          status: 200,
          headers: {
            'Content-Type': mime,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      } catch {
        return new Response('Internal Error', {
          status: 500,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    });
  };

  const createMainWindow = () => {
    Menu.setApplicationMenu(null);

    const windowOptions = {
      width: 1280,
      height: 760,
      minWidth: 640,
      minHeight: 400,
      title: 'Maldição Estudantil Final Edition',
      backgroundColor: '#070709',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: !app.isPackaged,
      },
    };

    if (fs.existsSync(ICON_PATH)) {
      windowOptions.icon = ICON_PATH;
    }

    mainWindow = new BrowserWindow(windowOptions);

    mainWindow.once('ready-to-show', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
      }
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) {
        void shell.openExternal(url);
      }
      return { action: 'deny' };
    });

    mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
      if (!targetUrl.startsWith(APP_ORIGIN)) {
        event.preventDefault();
      }
    });

    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      const isF11 = input.key === 'F11';
      const isAltEnter = input.alt && input.key === 'Enter';
      if ((isF11 || isAltEnter) && mainWindow && !mainWindow.isDestroyed()) {
        event.preventDefault();
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    void mainWindow.loadURL(`${APP_ORIGIN}/`);
  };

  ipcMain.handle('app:quit', () => {
    app.quit();
  });

  ipcMain.handle('app:toggle-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle('app:is-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    return mainWindow.isFullScreen();
  });

  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    registerAppProtocol();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
