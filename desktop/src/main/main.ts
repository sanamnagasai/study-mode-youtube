import { app, BrowserWindow, ipcMain, session } from 'electron';
import path from 'node:path';
import isDev from 'electron-is-dev';
import { startProxy, stopProxy, setStudyModeEnabled } from './proxyServer';
import { getBackendClient } from './studyController';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      // Allow YouTube embed iframe to load (needed when app is loaded from localhost/file)
      webSecurity: false
    }
  });

  if (isDev) {
    await mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    await mainWindow.loadFile(
      path.join(__dirname, '../renderer/index.html')
    );
  }

  // Mark embedded webview requests so proxy allows them.
  session.defaultSession.webRequest.onBeforeSendHeaders(
    (details, callback) => {
      if (details.resourceType === 'xhr' || details.resourceType === 'webSocket') {
        callback({ requestHeaders: details.requestHeaders });
        return;
      }

      if (details.webContentsId && details.url.includes('youtube.com')) {
        details.requestHeaders['x-study-embedded'] = '1';
      }
      callback({ requestHeaders: details.requestHeaders });
    }
  );
}

app.whenReady().then(async () => {
  await startProxy();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on('window-all-closed', async () => {
  await stopProxy();
  if (process.platform !== 'darwin') app.quit();
});

// IPC handlers
ipcMain.handle('study:setMode', async (_e, enabled: boolean) => {
  setStudyModeEnabled(enabled);
  const backend = getBackendClient();
  await backend.setStudyMode(enabled);
  return { enabled };
});

ipcMain.handle('study:getStatus', async () => {
  const backend = getBackendClient();
  return backend.getStatus();
});

ipcMain.handle('study:unlock', async (_e, code: string) => {
  const backend = getBackendClient();
  const result = await backend.unlock(code);
  if (result.unlocked) {
    setStudyModeEnabled(false);
  }
  return result;
});

