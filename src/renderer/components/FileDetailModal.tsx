import React from 'react';
import { ScanResult } from '../types';

interface Props {
  result: ScanResult;
  onClose: () => void;
}

export function FileDetailModal({ result, onClose }: Props) {
  // 按規則分組顯示
  const matchesByRule = result.matches.reduce((acc, match) => {
    if (!acc[match.ruleName]) {
      acc[match.ruleName] = [];
    }
    acc[match.ruleName].push(match);
    return acc;
  }, {} as Record<string, typeof result.matches>);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">檔案詳情</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontWeight: 500, marginBottom: '0.25rem' }}>
              {result.fileName}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {result.filePath}
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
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
          </div>

          <div className="match-list">
            {Object.entries(matchesByRule).map(([ruleName, matches]) => (
              <div key={ruleName} style={{ marginBottom: '1rem' }}>
                <h4
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    marginBottom: '0.5rem',
                    color: 'var(--primary-color)',
                  }}
                >
                  {ruleName} ({matches.length} 筆)
                </h4>
                <div
                  style={{
                    background: 'var(--bg-color)',
                    borderRadius: '0.25rem',
                    padding: '0.5rem',
                  }}
                >
                  {matches.map((match, index) => (
                    <div key={index} className="match-item">
                      <span className="match-value">{match.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            關閉
          </button>
        </div>
      </div>
    </div>
  );
}
