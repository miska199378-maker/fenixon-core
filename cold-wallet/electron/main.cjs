const { app, BrowserWindow, dialog, ipcMain, session } = require('electron');
const fs = require('fs');
const path = require('path');

if (process.env.PORTABLE_EXECUTABLE_DIR) {
  const portableDataDir = path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'FENIXON_Vault_Data');
  try {
    fs.mkdirSync(portableDataDir, { recursive: true });
    app.setPath('userData', portableDataDir);
    app.setPath('sessionData', path.join(portableDataDir, 'Session'));
    app.setPath('cache', path.join(portableDataDir, 'Cache'));
    app.setPath('logs', path.join(portableDataDir, 'Logs'));
  } catch (_err) {
    // Keep default Electron path if portable folder is read-only
  }
}

let airGapOffline = true;
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 390,
    minHeight: 620,
    backgroundColor: '#0A0A0C',
    title: 'FENIXON Cold Vault',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Strict network firewall when Air-Gap Offline mode is ON
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url || '';
    if (url.startsWith('file://') || url.startsWith('devtools://') || url.startsWith('data:')) {
      return callback({ cancel: false });
    }
    if (airGapOffline) {
      return callback({ cancel: true });
    }
    // Only allow official FENIXON read/broadcast API in Watch-Only Online mode
    if (url.startsWith('https://fenixoncoin.xyz/api/')) {
      return callback({ cancel: false });
    }
    return callback({ cancel: true });
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

ipcMain.handle('vault:get-airgap', () => airGapOffline);
ipcMain.handle('vault:set-airgap', (_ev, nextVal) => {
  airGapOffline = Boolean(nextVal);
  return airGapOffline;
});

ipcMain.handle('vault:save-file', async (_ev, defaultName, content) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName,
    filters: [
      { name: 'FENIXON Vault', extensions: ['fnxvault', 'json', 'txt'] },
    ],
  });
  if (canceled || !filePath) return { ok: false };
  fs.writeFileSync(filePath, String(content), { encoding: 'utf8', mode: 0o600 });
  return { ok: true, filePath };
});

ipcMain.handle('vault:open-file', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'FENIXON Vault', extensions: ['fnxvault', 'json'] }],
  });
  if (canceled || !filePaths.length) return { ok: false };
  const content = fs.readFileSync(filePaths[0], 'utf8');
  return { ok: true, content, filePath: filePaths[0] };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
