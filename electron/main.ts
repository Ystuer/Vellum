// Desktop shell: runs the vault server in-process on localhost and shows the
// built UI in a window. Notes live in the OS user-data folder, apart from the
// app, so an update replaces the app and never touches them (docs/PROJECT.md §11).

import * as path from 'node:path';
import { serve } from '@hono/node-server';
import { app, BrowserWindow, dialog, safeStorage, shell } from 'electron';
import updater from 'electron-updater';
import { encryptedFileKeyStore, type AiKeyStore } from '../server/ai/keyStore.ts';
import { createApp } from '../server/app.ts';
import { initVaults } from '../server/vaultRegistry.ts';

// Fixed, not random: the UI keeps preferences (theme, panel widths, player
// view) in localStorage, which is scoped to the origin — port included.
const PORT = 5180;
const HOST = '127.0.0.1';
const APP_URL = `http://${HOST}:${PORT}/`;

let mainWindow: BrowserWindow | null = null;

function listen(fetch: (request: Request) => Response | Promise<Response>): Promise<void> {
  return new Promise((resolve, reject) => {
    const server = serve({ fetch, port: PORT, hostname: HOST }, () => resolve());
    server.once('error', (err: NodeJS.ErrnoException) => {
      reject(
        err.code === 'EADDRINUSE'
          ? new Error(`Port ${PORT} is already in use by another program. Close it and start Vellum again.`)
          : err,
      );
    });
  });
}

function openExternally(url: string): void {
  if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Vellum',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  // Web links in notes open in the system browser; the app window only ever
  // shows the app itself.
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternally(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(APP_URL)) return;
    event.preventDefault();
    openExternally(url);
  });
  win.on('closed', () => {
    mainWindow = null;
  });
  void win.loadURL(APP_URL);
  mainWindow = win;
}

function checkForUpdates(): void {
  // Offline or a failed check is normal for a local-first app and must not
  // interrupt the user; the next launch tries again.
  updater.autoUpdater.checkForUpdatesAndNotify().catch((err: unknown) => {
    console.error('Update check failed:', err);
  });
}

// The API key is encrypted with the OS account (DPAPI on Windows) and kept in
// the user-data folder, outside every vault, so exporting or syncing a vault
// never carries it. Without OS encryption (rare, some Linux setups) there is
// no key store and the settings screen says to use ANTHROPIC_API_KEY.
function createAiKeyStore(): AiKeyStore | undefined {
  if (!safeStorage.isEncryptionAvailable()) return undefined;
  return encryptedFileKeyStore(path.join(app.getPath('userData'), 'ai-key'), {
    encrypt: (plainText) => safeStorage.encryptString(plainText),
    decrypt: (encrypted) => safeStorage.decryptString(encrypted),
  });
}

async function start(): Promise<void> {
  await initVaults(path.join(app.getPath('userData'), 'vaults'));
  await listen(
    createApp({
      staticDir: path.join(app.getAppPath(), 'dist'),
      aiKeyStore: createAiKeyStore(),
    }).fetch,
  );
  createWindow();
  if (app.isPackaged) checkForUpdates();
}

// One instance only: a second one could not bind the port, and two servers
// writing the same vault would race each other.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow === null) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start).catch((err: unknown) => {
    dialog.showErrorBox(
      'Vellum could not start',
      err instanceof Error ? err.message : String(err),
    );
    app.quit();
  });
}
