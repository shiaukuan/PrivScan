import { contextBridge, ipcRenderer } from 'electron';
import { Rule, ScanResult, ScanProgress, FileType } from './types';

contextBridge.exposeInMainWorld('electronAPI', {
  // 資料夾選擇
  selectFolders: (): Promise<string[]> => ipcRenderer.invoke('select-folders'),

  // 規則管理
  getRules: (): Promise<Rule[]> => ipcRenderer.invoke('get-rules'),
  saveRules: (rules: Rule[]): Promise<boolean> => ipcRenderer.invoke('save-rules', rules),
  resetRules: (): Promise<Rule[]> => ipcRenderer.invoke('reset-rules'),

  // 檔案類型管理
  getFileTypes: (): Promise<FileType[]> => ipcRenderer.invoke('get-file-types'),
  saveFileTypes: (fileTypes: FileType[]): Promise<boolean> => ipcRenderer.invoke('save-file-types', fileTypes),
  resetFileTypes: (): Promise<FileType[]> => ipcRenderer.invoke('reset-file-types'),

  // 掃描功能
  scanFolders: (folders: string[]): Promise<ScanResult[]> => ipcRenderer.invoke('scan-folders', folders),
  onScanProgress: (callback: (progress: ScanProgress) => void) => {
    ipcRenderer.on('scan-progress', (_event, progress) => callback(progress));
  },
  removeScanProgressListener: () => {
    ipcRenderer.removeAllListeners('scan-progress');
  },

  // 檔案操作
  deleteFile: (filePath: string): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('delete-file', filePath),
  readFileMatches: (filePath: string): Promise<ScanResult | null> =>
    ipcRenderer.invoke('read-file-matches', filePath),
});
