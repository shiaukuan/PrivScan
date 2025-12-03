import React, { useState, useEffect } from 'react';
import { Rule } from '../types';

interface Props {
  rule: Rule;
  isNew: boolean;
  onSave: (rule: Rule) => void;
  onClose: () => void;
}

export function RuleEditModal({ rule, isNew, onSave, onClose }: Props) {
  const [name, setName] = useState(rule.name);
  const [pattern, setPattern] = useState(rule.pattern);
  const [testText, setTestText] = useState('');
  const [testResults, setTestResults] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (testText && pattern) {
      try {
        const regex = new RegExp(pattern, 'g');
        const matches: string[] = [];
        let match;
        while ((match = regex.exec(testText)) !== null) {
          matches.push(match[0]);
        }
        setTestResults(matches);
        setError('');
      } catch (e) {
        setTestResults([]);
        setError('正則表達式語法錯誤');
      }
    } else {
      setTestResults([]);
    }
  }, [testText, pattern]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('請輸入規則名稱');
      return;
    }
    if (!pattern.trim()) {
      alert('請輸入正則表達式');
      return;
    }

    try {
      new RegExp(pattern);
    } catch {
      alert('正則表達式語法錯誤');
      return;
    }

    onSave({
      ...rule,
      name: name.trim(),
      pattern: pattern.trim(),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{isNew ? '新增規則' : '編輯規則'}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">規則名稱</label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：護照號碼"
            />
          </div>

          <div className="form-group">
            <label className="form-label">正則表達式</label>
            <input
              type="text"
              className="form-input"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="例如：[A-Z]\d{8}"
              style={{ fontFamily: 'monospace' }}
            />
            {error && (
              <div style={{ color: 'var(--danger-color)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                {error}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">測試文字（可選）</label>
            <textarea
              className="form-input"
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="輸入測試文字以驗證正則表達式"
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>

          {testResults.length > 0 && (
            <div
              style={{
                background: 'var(--bg-color)',
                padding: '0.75rem',
                borderRadius: '0.25rem',
              }}
            >
              <div style={{ fontWeight: 500, marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                匹配結果 ({testResults.length} 筆)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                {testResults.map((result, index) => (
                  <span key={index} className="match-value">
                    {result}
                  </span>
                ))}
              </div>
            </div>
          )}

          {testText && testResults.length === 0 && !error && (
            <div
              style={{
                background: 'var(--bg-color)',
                padding: '0.75rem',
                borderRadius: '0.25rem',
                color: 'var(--text-secondary)',
              }}
            >
              未找到匹配項目
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            儲存
          </button>
        </div>
      </div>
    </div>
  );
}
