export interface Rule {
  id: string;
  name: string;
  pattern: string;
  enabled: boolean;
  isDefault?: boolean;
}

export interface Match {
  ruleId: string;
  ruleName: string;
  value: string;
  position: number;
}

export interface RuleStats {
  ruleId: string;
  ruleName: string;
  count: number;
}

export interface ScanResult {
  filePath: string;
  fileName: string;
  fileType: string;
  totalMatches: number;
  ruleStats: RuleStats[];
  matches: Match[];
}

export interface ScanProgress {
  currentFile: string;
  processedFiles: number;
  totalFiles: number;
}

export interface FileType {
  extension: string;
  isDefault: boolean;
  readMode: 'text' | 'office';
  enabled: boolean;
}

declare global {
  interface Window {
    electronAPI: {
      selectFolders: () => Promise<string[]>;
      getRules: () => Promise<Rule[]>;
      saveRules: (rules: Rule[]) => Promise<boolean>;
      resetRules: () => Promise<Rule[]>;
      getFileTypes: () => Promise<FileType[]>;
      saveFileTypes: (fileTypes: FileType[]) => Promise<boolean>;
      resetFileTypes: () => Promise<FileType[]>;
      scanFolders: (folders: string[]) => Promise<ScanResult[]>;
      onScanProgress: (callback: (progress: ScanProgress) => void) => void;
      removeScanProgressListener: () => void;
      deleteFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
      readFileMatches: (filePath: string) => Promise<ScanResult | null>;
    };
  }
}
