import * as fs from 'fs';
import * as path from 'path';
import JSZip from 'jszip';
import { Rule, Match, RuleStats, ScanResult, ScanProgress, FileType } from './types';

/**
 * 掃描目錄
 */
export async function scanDirectory(
  dirPath: string,
  rules: Rule[],
  fileTypes: FileType[],
  onProgress: (progress: ScanProgress) => void,
  specificFile?: string
): Promise<ScanResult[]> {
  const results: ScanResult[] = [];
  const supportedExtensions = fileTypes.map(ft => ft.extension);
  const fileTypeMap = new Map(fileTypes.map(ft => [ft.extension, ft]));
  const files = await getFilesRecursively(dirPath, supportedExtensions, specificFile);

  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const fileType = fileTypeMap.get(ext);

    onProgress({
      currentFile: fileName,
      processedFiles: i + 1,
      totalFiles: files.length,
    });

    try {
      let text = '';

      if (fileType?.readMode === 'office') {
        // Office 文件需要特殊解析器
        if (ext === '.docx') {
          text = await extractDocxText(filePath);
        } else if (ext === '.xlsx') {
          text = await extractXlsxText(filePath);
        } else if (ext === '.pptx') {
          text = await extractPptxText(filePath);
        } else if (ext === '.pdf') {
          text = await extractPdfText(filePath);
        } else if (ext === '.doc') {
          // .doc 格式較難處理，嘗試讀取純文字
          try {
            text = await fs.promises.readFile(filePath, 'utf-8');
          } catch {
            // 二進位格式，跳過
            continue;
          }
        }
      } else {
        // 純文字檔案直接讀取
        try {
          text = await fs.promises.readFile(filePath, 'utf-8');
        } catch {
          // 無法讀取，跳過
          continue;
        }
      }

      if (!text) continue;

      // 掃描個資
      const { matches, ruleStats, totalMatches } = scanText(text, rules);

      if (totalMatches > 0) {
        results.push({
          filePath,
          fileName,
          fileType: ext.slice(1).toUpperCase(),
          totalMatches,
          ruleStats,
          matches,
        });
      }
    } catch (error) {
      console.error(`處理檔案失敗: ${filePath}`, error);
    }
  }

  return results;
}

/**
 * 遞迴取得所有支援的檔案
 */
async function getFilesRecursively(dirPath: string, supportedExtensions: string[], specificFile?: string): Promise<string[]> {
  const files: string[] = [];

  if (specificFile) {
    const fullPath = path.join(dirPath, specificFile);
    if (fs.existsSync(fullPath)) {
      return [fullPath];
    }
    return [];
  }

  async function traverse(currentPath: string) {
    const entries = await fs.promises.readdir(currentPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentPath, entry.name);

      if (entry.isDirectory()) {
        // 跳過隱藏資料夾和 node_modules
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await traverse(fullPath);
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (supportedExtensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  }

  await traverse(dirPath);
  return files;
}

/**
 * 掃描文字內容
 */
function scanText(
  text: string,
  rules: Rule[]
): { matches: Match[]; ruleStats: RuleStats[]; totalMatches: number } {
  const matches: Match[] = [];
  const statsMap = new Map<string, number>();

  for (const rule of rules) {
    try {
      const regex = new RegExp(rule.pattern, 'g');
      let match: RegExpExecArray | null;

      while ((match = regex.exec(text)) !== null) {
        matches.push({
          ruleId: rule.id,
          ruleName: rule.name,
          value: match[0],
          position: match.index,
        });

        statsMap.set(rule.id, (statsMap.get(rule.id) || 0) + 1);
      }
    } catch (error) {
      console.error(`規則 "${rule.name}" 的正則表達式無效:`, error);
    }
  }

  const ruleStats: RuleStats[] = rules
    .filter((rule) => statsMap.has(rule.id))
    .map((rule) => ({
      ruleId: rule.id,
      ruleName: rule.name,
      count: statsMap.get(rule.id)!,
    }));

  return {
    matches,
    ruleStats,
    totalMatches: matches.length,
  };
}

/**
 * 從 DOCX 提取文字
 */
async function extractDocxText(filePath: string): Promise<string> {
  const data = await fs.promises.readFile(filePath);
  const zip = await JSZip.loadAsync(data);

  let text = '';

  // 主文件
  const docFile = zip.file('word/document.xml');
  if (docFile) {
    const content = await docFile.async('string');
    text += extractTextFromXml(content, /<w:t[^>]*>([^<]*)<\/w:t>/g);
  }

  // 頁首頁尾
  for (const [name, file] of Object.entries(zip.files)) {
    if (/word\/(header|footer)\d+\.xml/.test(name) && !file.dir) {
      const content = await file.async('string');
      text += ' ' + extractTextFromXml(content, /<w:t[^>]*>([^<]*)<\/w:t>/g);
    }
  }

  return text;
}

/**
 * 從 XLSX 提取文字
 */
async function extractXlsxText(filePath: string): Promise<string> {
  const data = await fs.promises.readFile(filePath);
  const zip = await JSZip.loadAsync(data);

  let text = '';

  // 共用字串表
  const sharedStrings = zip.file('xl/sharedStrings.xml');
  if (sharedStrings) {
    const content = await sharedStrings.async('string');
    text += extractTextFromXml(content, /<t[^>]*>([^<]*)<\/t>/g);
  }

  // 工作表
  for (const [name, file] of Object.entries(zip.files)) {
    if (/xl\/worksheets\/sheet\d+\.xml/.test(name) && !file.dir) {
      const content = await file.async('string');
      text += ' ' + extractTextFromXml(content, /<t[^>]*>([^<]*)<\/t>/g);
    }
  }

  return text;
}

/**
 * 從 PPTX 提取文字
 */
async function extractPptxText(filePath: string): Promise<string> {
  const data = await fs.promises.readFile(filePath);
  const zip = await JSZip.loadAsync(data);

  let text = '';

  // 投影片
  for (const [name, file] of Object.entries(zip.files)) {
    if (/ppt\/slides\/slide\d+\.xml/.test(name) && !file.dir) {
      const content = await file.async('string');
      text += ' ' + extractTextFromXml(content, /<a:t[^>]*>([^<]*)<\/a:t>/g);
    }
  }

  return text;
}

/**
 * 從 PDF 提取文字
 */
async function extractPdfText(filePath: string): Promise<string> {
  try {
    // 動態載入 pdfjs-dist（使用 legacy 版本以避免 worker 問題）
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

    // 在 Node.js 環境禁用 worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';

    const data = new Uint8Array(await fs.promises.readFile(filePath));
    const loadingTask = pdfjsLib.getDocument({ data, useWorkerFetch: false, isEvalSupported: false, useSystemFonts: true });
    const pdf = await loadingTask.promise;

    let text = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: unknown) => {
          const textItem = item as { str?: string };
          return textItem.str || '';
        })
        .join(' ');
      text += pageText + '\n';
    }

    return text;
  } catch (error) {
    console.error('PDF 解析失敗:', error);
    return '';
  }
}

/**
 * 從 XML 提取文字
 */
function extractTextFromXml(xml: string, pattern: RegExp): string {
  const texts: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(xml)) !== null) {
    if (match[1]) {
      texts.push(match[1]);
    }
  }

  return texts.join(' ');
}
