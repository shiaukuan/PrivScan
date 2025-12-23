# PrivScan - 個資掃描桌面應用程式

PrivScan 是一個基於 Electron + React 開發的桌面應用程式，用於掃描檔案中的個人資料（PII - Personally Identifiable Information）。支援多種檔案格式，可自訂偵測規則，協助企業與個人進行個資盤點與合規檢查。

## 功能特色

### 掃描功能
- 支援多個資料夾同時掃描
- 遞迴掃描子目錄
- 即時顯示掃描進度

### 支援的檔案格式
| 格式 | 說明 |
|------|------|
| `.docx` | Microsoft Word 文件 |
| `.xlsx` | Microsoft Excel 試算表 |
| `.pptx` | Microsoft PowerPoint 簡報 |
| `.pdf` | PDF 文件 |
| `.csv` | CSV 資料檔 |
| `.txt` | 純文字檔 |
| `.json` | JSON 資料檔 |
| `.doc` | 舊版 Word 文件（部分支援）|

### 預設偵測規則
| 規則名稱 | 說明 | 範例 |
|----------|------|------|
| 身分證字號 | 台灣身分證字號 | A123456789 |
| 手機號碼 | 台灣行動電話 | 0912-345-678 |
| 電話號碼（市話） | 台灣市內電話 | 02-2345-6789 |
| 信用卡號 | 16 位信用卡號碼 | 4532-1234-5678-9012 |
| 電子郵件 | Email 地址 | user@example.com |
| 地址 | 台灣地址格式 | 台北市中正區重慶南路一段122號 |
| 姓名 | 中文姓名（常見姓氏） | 王小明先生 |

### 設定功能
- 新增自訂正則表達式規則
- 編輯現有規則
- 刪除自訂規則
- 啟用/停用個別規則
- 規則設定持久化儲存
- 重設為預設規則

### 結果檢視
- 顯示含有個資的檔案清單
- 每個檔案顯示各規則比對統計
- 支援多種排序方式（總筆數、檔案名稱、各規則筆數）
- 點擊檔案查看詳細匹配內容
- 可直接刪除含有個資的檔案

## 系統需求

- Node.js 18.x 或更高版本
- npm 9.x 或更高版本
- Windows / macOS / Linux

## 安裝與建構

### 1. 取得原始碼

```bash
git clone <repository-url>
cd PrivScan
```

### 2. 安裝相依套件

```bash
npm install
```

### 3. 建構專案

```bash
# 建構整個專案（前端 + 後端）
npm run build

# 或分別建構
npm run build:renderer  # 建構 React 前端
npm run build:main      # 建構 Electron 主進程
```

### 4. 啟動應用程式

```bash
# 生產模式
npm start

# 開發模式（支援熱重載）
npm run dev
```

## 打包成執行檔

使用 electron-builder 將應用程式打包成獨立執行檔。

### 打包指令

```bash
# 打包當前平台（不建立安裝檔，僅輸出目錄）
npm run pack

# 打包當前平台（建立安裝檔）
npm run dist

# 指定平台打包
npm run dist:win      # Windows（.exe 安裝檔 + 免安裝版）
npm run dist:mac      # macOS（.dmg + .zip）
npm run dist:linux    # Linux（.AppImage + .deb）
```

### 輸出位置

打包完成後，執行檔位於 `release/` 目錄：

```
release/
├── win-unpacked/           # Windows 免安裝版目錄
│   └── PrivScan.exe        # 可直接執行
├── PrivScan Setup 1.0.0.exe    # Windows 安裝檔
├── PrivScan 1.0.0.exe      # Windows 免安裝單檔（portable）
├── PrivScan-1.0.0.dmg      # macOS 安裝映像檔
├── PrivScan-1.0.0-arm64.dmg    # macOS Apple Silicon 版
└── PrivScan-1.0.0.AppImage # Linux 可執行檔
```

### Windows 打包輸出說明

| 檔案 | 說明 |
|------|------|
| `PrivScan Setup x.x.x.exe` | NSIS 安裝檔，會安裝到 Program Files |
| `PrivScan x.x.x.exe` | Portable 免安裝版，可放隨身碟直接執行 |
| `win-unpacked/` | 解壓後的應用程式目錄 |

### 自訂應用程式圖示

將圖示檔案放入 `build/` 目錄：

```
build/
├── icon.ico      # Windows 圖示（256x256 或更大）
├── icon.icns     # macOS 圖示
└── icon.png      # Linux 圖示（512x512 建議）
```

> 提示：可使用 [electron-icon-builder](https://www.npmjs.com/package/electron-icon-builder) 從單一 PNG 生成所有格式。

### 打包設定

打包設定位於 `package.json` 的 `build` 區段：

```json
{
  "build": {
    "appId": "com.privscan.app",
    "productName": "PrivScan",
    "directories": {
      "output": "release"
    },
    "win": {
      "target": ["nsis", "portable"]
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true
    }
  }
}
```

### 跨平台打包注意事項

| 目標平台 | 建議的打包環境 |
|----------|----------------|
| Windows | Windows 或 Linux (wine) |
| macOS | macOS（需要 Apple 開發者憑證進行簽章）|
| Linux | Linux 或 macOS |

> 注意：macOS 應用程式若要分發給其他使用者，需要進行程式碼簽章，否則會顯示「無法驗證開發者」警告。

## 開發指南

### 專案結構

```
PrivScan/
├── src/
│   ├── main/                    # Electron 主進程
│   │   ├── main.ts              # 主進程入口
│   │   ├── preload.ts           # 預載腳本（IPC 橋接）
│   │   ├── scanner.ts           # 檔案掃描與個資偵測
│   │   ├── types.ts             # TypeScript 型別定義
│   │   └── scanner.test.ts      # 單元測試
│   │
│   └── renderer/                # React 前端
│       ├── index.html           # HTML 入口
│       ├── main.tsx             # React 入口
│       ├── App.tsx              # 主應用元件
│       ├── types.ts             # 前端型別定義
│       ├── styles/
│       │   └── global.css       # 全域樣式
│       ├── pages/
│       │   ├── ScanPage.tsx     # 掃描頁面
│       │   └── SettingsPage.tsx # 設定頁面
│       └── components/
│           ├── FileDetailModal.tsx    # 檔案詳情彈窗
│           ├── DeleteConfirmModal.tsx # 刪除確認彈窗
│           └── RuleEditModal.tsx      # 規則編輯彈窗
│
├── dist/                        # 建構輸出目錄
├── test-data/                   # 測試用資料
├── package.json
├── tsconfig.json                # React TypeScript 配置
├── tsconfig.main.json           # Electron TypeScript 配置
├── vite.config.ts               # Vite 建構配置
└── vitest.config.ts             # 測試配置
```

### 主要技術棧

| 技術 | 用途 |
|------|------|
| Electron 28 | 桌面應用框架 |
| React 18 | 前端 UI 框架 |
| TypeScript 5 | 型別安全 |
| Vite 5 | 前端建構工具 |
| JSZip | 解析 Office 文件 |
| pdfjs-dist | 解析 PDF 文件 |
| electron-store | 設定持久化儲存 |
| Vitest | 單元測試框架 |

### 新增偵測規則

#### 方式一：透過 UI 新增
1. 點擊「設定」頁籤
2. 點擊「+ 新增規則」
3. 輸入規則名稱和正則表達式
4. 使用測試文字驗證規則
5. 點擊「儲存」

#### 方式二：修改程式碼預設規則

編輯 `src/main/main.ts` 中的 `DEFAULT_RULES` 陣列：

```typescript
const DEFAULT_RULES: Rule[] = [
  // ... 現有規則
  {
    id: 'passport',           // 唯一識別碼
    name: '護照號碼',          // 顯示名稱
    pattern: '[A-Z]\\d{8}',   // 正則表達式（需轉義反斜線）
    enabled: true,            // 預設啟用
    isDefault: true,          // 標記為預設規則
  },
];
```

### 新增檔案格式支援

1. 編輯 `src/main/scanner.ts`
2. 在 `SUPPORTED_EXTENSIONS` 新增副檔名
3. 在 `scanDirectory` 函數中新增對應的處理邏輯
4. 實作文字提取函數

範例：
```typescript
// 1. 新增支援的副檔名
const SUPPORTED_EXTENSIONS = [
  '.docx', '.xlsx', '.pptx', '.pdf',
  '.csv', '.txt', '.json', '.doc',
  '.rtf'  // 新增 RTF 支援
];

// 2. 在 scanDirectory 中新增處理
if (ext === '.rtf') {
  text = await extractRtfText(filePath);
}

// 3. 實作提取函數
async function extractRtfText(filePath: string): Promise<string> {
  // 實作 RTF 文字提取邏輯
}
```

### 修改 UI 樣式

全域樣式位於 `src/renderer/styles/global.css`，使用 CSS 變數方便自訂：

```css
:root {
  --primary-color: #2563eb;     /* 主色調 */
  --primary-hover: #1d4ed8;     /* 主色調懸停 */
  --danger-color: #dc2626;      /* 危險/刪除色 */
  --bg-color: #f8fafc;          /* 背景色 */
  --card-bg: #ffffff;           /* 卡片背景 */
  --text-color: #1e293b;        /* 主要文字色 */
  --text-secondary: #64748b;    /* 次要文字色 */
  --border-color: #e2e8f0;      /* 邊框色 */
}
```

## 測試

### 執行單元測試

```bash
npm test
```

### 測試資料

專案包含 `test-data/` 目錄，內有測試用檔案：
- `sample.txt` - 純文字測試檔
- `sample.json` - JSON 測試檔
- `sample.csv` - CSV 測試檔

## IPC 通訊 API

前端透過 `window.electronAPI` 與主進程通訊：

| 方法 | 說明 |
|------|------|
| `selectFolders()` | 開啟資料夾選擇對話框 |
| `getRules()` | 取得所有偵測規則 |
| `saveRules(rules)` | 儲存規則設定 |
| `resetRules()` | 重設為預設規則 |
| `scanFolders(folders)` | 掃描指定資料夾 |
| `onScanProgress(callback)` | 監聽掃描進度 |
| `deleteFile(filePath)` | 刪除檔案 |
| `readFileMatches(filePath)` | 重新讀取檔案匹配結果 |

## 常見問題

### Q: 為什麼某些 PDF 無法正確解析？
A: PDF 解析依賴文字層，若 PDF 為純圖片掃描檔，需先進行 OCR 處理。

### Q: 如何增加對舊版 .doc 格式的支援？
A: 舊版 .doc 為二進位格式，建議使用 LibreOffice 等工具先轉換為 .docx。

### Q: 規則設定儲存在哪裡？
A: 使用 electron-store，儲存位置依作業系統：
- Windows: `%APPDATA%/privscan/config.json`
- macOS: `~/Library/Application Support/privscan/config.json`
- Linux: `~/.config/privscan/config.json`


# 打包成linux
### 在 Windows PowerShell 中執行
cd C:\Users\kuan6\work\PrivScan

### 使用 Node.js Docker 映像打包
docker run --rm -v ${PWD}:/app -w /app electronuserland/builder:wine npm install
docker run --rm -v ${PWD}:/app -w /app electronuserland/builder:wine npm run dist:linux

## 授權

MIT License
