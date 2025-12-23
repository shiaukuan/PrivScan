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
