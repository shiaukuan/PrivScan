import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import Store from 'electron-store';
import { scanDirectory } from './scanner';
import { Rule, ScanResult } from './types';

const store = new Store();

let mainWindow: BrowserWindow | null = null;

// 預設規則
const DEFAULT_RULES: Rule[] = [
  {
    id: 'id-card',
    name: '身分證字號',
    pattern: '[A-Z][12]\\d{8}',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'mobile-phone',
    name: '手機號碼',
    pattern: '09\\d{2}[-\\s]?\\d{3}[-\\s]?\\d{3}',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'landline',
    name: '電話號碼（市話）',
    pattern: '\\(?0[2-9]\\)?[-\\s]?\\d{3,4}[-\\s]?\\d{4}',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'credit-card',
    name: '信用卡號',
    pattern: '\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'email',
    name: '電子郵件',
    pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'address',
    name: '地址',
    pattern: '[\\u4e00-\\u9fa5]{2,3}[市縣][\\u4e00-\\u9fa5]{1,4}[區鄉鎮市][\\u4e00-\\u9fa5]{1,20}[路街道巷弄]\\d{1,5}[號樓之\\-\\d]*',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'name',
    name: '姓名',
    pattern: '[陳林黃張李王吳劉蔡楊許鄭謝郭洪邱曾廖賴徐周葉蘇莊呂江何蕭羅高潘簡朱鍾彭游詹胡施沈余盧梁趙顏柯翁魏孫戴][\\u4e00-\\u9fa5]{1,3}(?:先生|小姐|女士|經理|主任|老師|醫師|律師)?',
    enabled: true,
    isDefault: true,
  },
];

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 開發環境載入 Vite 開發伺服器
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // 初始化預設規則
  if (!store.has('rules')) {
    store.set('rules', DEFAULT_RULES);
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 處理：選擇資料夾
ipcMain.handle('select-folders', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'multiSelections'],
    title: '選擇要掃描的資料夾',
  });
  return result.filePaths;
});

// IPC 處理：取得規則
ipcMain.handle('get-rules', () => {
  return store.get('rules', DEFAULT_RULES) as Rule[];
});

// IPC 處理：儲存規則
ipcMain.handle('save-rules', (_event, rules: Rule[]) => {
  store.set('rules', rules);
  return true;
});

// IPC 處理：重設規則為預設值
ipcMain.handle('reset-rules', () => {
  store.set('rules', DEFAULT_RULES);
  return DEFAULT_RULES;
});

// IPC 處理：掃描資料夾
ipcMain.handle('scan-folders', async (_event, folders: string[]) => {
  const rules = store.get('rules', DEFAULT_RULES) as Rule[];
  const enabledRules = rules.filter(r => r.enabled);

  const results: ScanResult[] = [];

  for (const folder of folders) {
    const folderResults = await scanDirectory(folder, enabledRules, (progress) => {
      mainWindow?.webContents.send('scan-progress', progress);
    });
    results.push(...folderResults);
  }

  return results;
});

// IPC 處理：刪除檔案
ipcMain.handle('delete-file', async (_event, filePath: string) => {
  try {
    await fs.promises.unlink(filePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

// IPC 處理：讀取檔案內容（用於詳細檢視）
ipcMain.handle('read-file-matches', async (_event, filePath: string) => {
  const rules = store.get('rules', DEFAULT_RULES) as Rule[];
  const enabledRules = rules.filter(r => r.enabled);

  const results = await scanDirectory(path.dirname(filePath), enabledRules, () => {}, path.basename(filePath));
  return results.find(r => r.filePath === filePath) || null;
});
