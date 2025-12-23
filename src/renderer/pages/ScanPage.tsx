import React, { useState, useEffect, useCallback } from 'react';
import { ScanResult, ScanProgress } from '../types';
import { FileDetailModal } from '../components/FileDetailModal';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';

type SortField = 'totalMatches' | 'fileName' | string;
type SortOrder = 'asc' | 'desc';

export function ScanPage() {
  const [folders, setFolders] = useState<string[]>([]);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [sortField, setSortField] = useState<SortField>('totalMatches');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedFile, setSelectedFile] = useState<ScanResult | null>(null);
  const [fileToDelete, setFileToDelete] = useState<ScanResult | null>(null);
  const [deleteThreshold, setDeleteThreshold] = useState<number>(1);
  const [filesToBatchDelete, setFilesToBatchDelete] = useState<ScanResult[]>([]);

  useEffect(() => {
    window.electronAPI.onScanProgress(setProgress);
    return () => {
      window.electronAPI.removeScanProgressListener();
    };
  }, []);

  const handleSelectFolders = async () => {
    const selected = await window.electronAPI.selectFolders();
    if (selected.length > 0) {
      setFolders((prev) => [...new Set([...prev, ...selected])]);
    }
  };

  const handleRemoveFolder = (folder: string) => {
    setFolders((prev) => prev.filter((f) => f !== folder));
  };

  const handleScan = async () => {
    if (folders.length === 0) return;

    setIsScanning(true);
    setResults([]);
    setProgress(null);

    try {
      const scanResults = await window.electronAPI.scanFolders(folders);
      setResults(scanResults);
    } catch (error) {
      console.error('掃描失敗:', error);
    } finally {
      setIsScanning(false);
      setProgress(null);
    }
  };

  const handleDeleteFile = async () => {
    if (!fileToDelete) return;

    const result = await window.electronAPI.deleteFile(fileToDelete.filePath);
    if (result.success) {
      setResults((prev) => prev.filter((r) => r.filePath !== fileToDelete.filePath));
    } else {
      alert(`刪除失敗: ${result.error}`);
    }
    setFileToDelete(null);
  };

  const handleBatchSelectDelete = () => {
    const filesToDelete = results.filter((r) => r.totalMatches >= deleteThreshold);
    if (filesToDelete.length === 0) {
      alert('沒有符合條件的檔案');
      return;
    }
    setFilesToBatchDelete(filesToDelete);
  };

  const handleBatchDelete = async () => {
    if (filesToBatchDelete.length === 0) return;

    const errors: string[] = [];
    const deletedPaths: string[] = [];

    for (const file of filesToBatchDelete) {
      const result = await window.electronAPI.deleteFile(file.filePath);
      if (result.success) {
        deletedPaths.push(file.filePath);
      } else {
        errors.push(`${file.fileName}: ${result.error}`);
      }
    }

    setResults((prev) => prev.filter((r) => !deletedPaths.includes(r.filePath)));
    setFilesToBatchDelete([]);

    if (errors.length > 0) {
      alert(`部分檔案刪除失敗:\n${errors.join('\n')}`);
    }
  };

  const sortedResults = useCallback(() => {
    return [...results].sort((a, b) => {
      let aValue: number | string;
      let bValue: number | string;

      if (sortField === 'totalMatches') {
        aValue = a.totalMatches;
        bValue = b.totalMatches;
      } else if (sortField === 'fileName') {
        aValue = a.fileName.toLowerCase();
        bValue = b.fileName.toLowerCase();
      } else {
        // 依照特定規則排序
        const aStats = a.ruleStats.find((s) => s.ruleId === sortField);
        const bStats = b.ruleStats.find((s) => s.ruleId === sortField);
        aValue = aStats?.count || 0;
        bValue = bStats?.count || 0;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      return sortOrder === 'asc'
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    });
  }, [results, sortField, sortOrder]);

  // 收集所有出現過的規則
  const allRuleIds = [...new Set(results.flatMap((r) => r.ruleStats.map((s) => s.ruleId)))];
  const ruleNameMap = new Map<string, string>();
  results.forEach((r) => {
    r.ruleStats.forEach((s) => {
      ruleNameMap.set(s.ruleId, s.ruleName);
    });
  });

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">選擇掃描資料夾</h2>
          <button className="btn btn-primary" onClick={handleSelectFolders}>
            + 新增資料夾
          </button>
        </div>

        {folders.length > 0 ? (
          <div className="folder-list">
            {folders.map((folder) => (
              <div key={folder} className="folder-tag">
                <span>{folder}</span>
                <button onClick={() => handleRemoveFolder(folder)}>×</button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <p>請點擊「新增資料夾」選擇要掃描的目錄</p>
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={handleScan}
          disabled={folders.length === 0 || isScanning}
        >
          {isScanning ? '掃描中...' : '開始掃描'}
        </button>

        {isScanning && progress && (
          <div className="progress-container">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{
                  width: `${(progress.processedFiles / progress.totalFiles) * 100}%`,
                }}
              />
            </div>
            <div className="progress-text">
              正在掃描: {progress.currentFile} ({progress.processedFiles}/{progress.totalFiles})
            </div>
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              掃描結果 ({results.length} 個檔案含有個資)
            </h2>
          </div>

          <div className="sort-controls">
            <span className="sort-label">排序：</span>
            <select
              className="sort-select"
              value={sortField}
              onChange={(e) => setSortField(e.target.value)}
            >
              <option value="totalMatches">個資總筆數</option>
              <option value="fileName">檔案名稱</option>
              {allRuleIds.map((id) => (
                <option key={id} value={id}>
                  {ruleNameMap.get(id)}
                </option>
              ))}
            </select>
            <select
              className="sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            >
              <option value="desc">由多到少</option>
              <option value="asc">由少到多</option>
            </select>
            <span style={{ marginLeft: '1rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem' }}>
              <span className="sort-label">個資筆數 ≥</span>
              <input
                type="number"
                min="1"
                value={deleteThreshold}
                onChange={(e) => setDeleteThreshold(Math.max(1, parseInt(e.target.value) || 1))}
                style={{
                  width: '60px',
                  padding: '0.25rem 0.5rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  marginRight: '0.5rem'
                }}
              />
              <button
                className="btn btn-danger btn-sm"
                onClick={handleBatchSelectDelete}
                disabled={results.length === 0}
              >
                全選刪除
              </button>
            </span>
          </div>

          <div>
            {sortedResults().map((result) => (
              <div
                key={result.filePath}
                className="file-item"
                onClick={() => setSelectedFile(result)}
              >
                <div className="file-header">
                  <span className="file-name">{result.fileName}</span>
                  <span className="file-type">{result.fileType}</span>
                </div>
                <div className="file-path">{result.filePath}</div>
                <div className="file-stats">
                  <span className="stats-badge highlight">
                    總計: {result.totalMatches} 筆
                  </span>
                  {result.ruleStats.map((stat) => (
                    <span key={stat.ruleId} className="stats-badge">
                      {stat.ruleName}: {stat.count} 筆
                    </span>
                  ))}
                </div>
                <div className="file-actions">
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(result);
                    }}
                  >
                    查看詳情
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFileToDelete(result);
                    }}
                  >
                    刪除檔案
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length === 0 && !isScanning && folders.length > 0 && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">✓</div>
            <p>未發現含有個資的檔案</p>
          </div>
        </div>
      )}

      {selectedFile && (
        <FileDetailModal
          result={selectedFile}
          onClose={() => setSelectedFile(null)}
        />
      )}

      {fileToDelete && (
        <DeleteConfirmModal
          fileNames={[fileToDelete.fileName]}
          onConfirm={handleDeleteFile}
          onCancel={() => setFileToDelete(null)}
        />
      )}

      {filesToBatchDelete.length > 0 && (
        <DeleteConfirmModal
          fileNames={filesToBatchDelete.map((f) => f.fileName)}
          onConfirm={handleBatchDelete}
          onCancel={() => setFilesToBatchDelete([])}
        />
      )}
    </div>
  );
}
