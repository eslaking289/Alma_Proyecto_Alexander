const { app, BrowserWindow, Menu } = require('electron');
const fs = require('fs');
const path = require('path');

function resolveAppHtml() {
  const packagedPath = path.join(process.resourcesPath || '', 'Biorreactor_REDS.html');
  if (fs.existsSync(packagedPath)) return packagedPath;
  return path.resolve(__dirname, '../public/assets/aistudio/Biorreactor_v6_1_REDS_copy_90d95ffd.html');
}

function createWindow() {
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 960,
    minHeight: 680,
    title: 'Biorreactor con serpentín helicoidal · REDS',
    backgroundColor: '#141414',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.loadFile(resolveAppHtml());
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
