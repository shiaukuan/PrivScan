import React, { useState, useEffect } from 'react';
import { Rule, FileType } from '../types';
import { RuleEditModal } from '../components/RuleEditModal';

export function SettingsPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [fileTypes, setFileTypes] = useState<FileType[]>([]);
  const [newExtension, setNewExtension] = useState('');

  useEffect(() => {
    loadRules();
    loadFileTypes();
  }, []);

  const loadRules = async () => {
    const loadedRules = await window.electronAPI.getRules();
    setRules(loadedRules);
  };

  const loadFileTypes = async () => {
    const loadedFileTypes = await window.electronAPI.getFileTypes();
    setFileTypes(loadedFileTypes);
  };

  const handleToggleFileType = async (extension: string) => {
    const updatedFileTypes = fileTypes.map((ft) =>
      ft.extension === extension ? { ...ft, enabled: !ft.enabled } : ft
    );
    setFileTypes(updatedFileTypes);
    await window.electronAPI.saveFileTypes(updatedFileTypes);
  };

  const handleAddFileType = async () => {
    let ext = newExtension.trim().toLowerCase();
    if (!ext) return;
    if (!ext.startsWith('.')) {
      ext = '.' + ext;
    }

    if (fileTypes.some((ft) => ft.extension === ext)) {
      alert('此檔案類型已存在');
      return;
    }

    const newFileType: FileType = {
      extension: ext,
      isDefault: false,
      readMode: 'text',
      enabled: true,
    };

    const updatedFileTypes = [...fileTypes, newFileType];
    setFileTypes(updatedFileTypes);
    await window.electronAPI.saveFileTypes(updatedFileTypes);
    setNewExtension('');
  };

  const handleDeleteFileType = async (extension: string) => {
    const ft = fileTypes.find((f) => f.extension === extension);
    if (ft?.isDefault) {
      alert('預設檔案類型無法刪除');
      return;
    }

    if (!confirm(`確定要刪除 ${extension} 嗎？`)) return;

    const updatedFileTypes = fileTypes.filter((f) => f.extension !== extension);
    setFileTypes(updatedFileTypes);
    await window.electronAPI.saveFileTypes(updatedFileTypes);
  };

  const handleResetFileTypes = async () => {
    if (!confirm('確定要重設為預設檔案類型嗎？這將刪除所有自訂類型。')) return;

    const defaultFileTypes = await window.electronAPI.resetFileTypes();
    setFileTypes(defaultFileTypes);
  };

  const handleToggleRule = async (ruleId: string) => {
    const updatedRules = rules.map((rule) =>
      rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
    );
    setRules(updatedRules);
    await window.electronAPI.saveRules(updatedRules);
  };

  const handleDeleteRule = async (ruleId: string) => {
    const rule = rules.find((r) => r.id === ruleId);
    if (rule?.isDefault) {
      alert('預設規則無法刪除');
      return;
    }

    if (!confirm('確定要刪除此規則嗎？')) return;

    const updatedRules = rules.filter((r) => r.id !== ruleId);
    setRules(updatedRules);
    await window.electronAPI.saveRules(updatedRules);
  };

  const handleSaveRule = async (rule: Rule) => {
    let updatedRules: Rule[];

    if (isCreating) {
      updatedRules = [...rules, { ...rule, id: `custom-${Date.now()}` }];
    } else {
      updatedRules = rules.map((r) => (r.id === rule.id ? rule : r));
    }

    setRules(updatedRules);
    await window.electronAPI.saveRules(updatedRules);
    setEditingRule(null);
    setIsCreating(false);
  };

  const handleResetRules = async () => {
    if (!confirm('確定要重設為預設規則嗎？這將刪除所有自訂規則。')) return;

    const defaultRules = await window.electronAPI.resetRules();
    setRules(defaultRules);
  };

  const handleCreateRule = () => {
    setIsCreating(true);
    setEditingRule({
      id: '',
      name: '',
      pattern: '',
      enabled: true,
      isDefault: false,
    });
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">個資偵測規則</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleResetRules}>
              重設為預設
            </button>
            <button className="btn btn-primary" onClick={handleCreateRule}>
              + 新增規則
            </button>
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>啟用</th>
              <th style={{ width: '150px' }}>名稱</th>
              <th>正則表達式</th>
              <th style={{ width: '80px' }}>類型</th>
              <th style={{ width: '120px' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td>
                  <div
                    className={`toggle ${rule.enabled ? 'active' : ''}`}
                    onClick={() => handleToggleRule(rule.id)}
                  />
                </td>
                <td>{rule.name}</td>
                <td>
                  <code
                    style={{
                      fontSize: '0.75rem',
                      wordBreak: 'break-all',
                      display: 'block',
                      maxWidth: '400px',
                    }}
                  >
                    {rule.pattern}
                  </code>
                </td>
                <td>
                  <span
                    className="stats-badge"
                    style={{
                      background: rule.isDefault
                        ? 'rgba(37, 99, 235, 0.1)'
                        : 'rgba(234, 179, 8, 0.1)',
                      color: rule.isDefault ? '#2563eb' : '#d97706',
                    }}
                  >
                    {rule.isDefault ? '預設' : '自訂'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setEditingRule(rule)}
                    >
                      編輯
                    </button>
                    {!rule.isDefault && (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteRule(rule.id)}
                      >
                        刪除
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {rules.length === 0 && (
          <div className="empty-state">
            <p>尚無規則，請點擊「新增規則」或「重設為預設」</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">掃描檔案類型設定</h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={handleResetFileTypes}>
              重設為預設
            </button>
            <input
              type="text"
              placeholder=".log"
              value={newExtension}
              onChange={(e) => setNewExtension(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddFileType()}
              style={{
                width: '80px',
                padding: '0.25rem 0.5rem',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
              }}
            />
            <button className="btn btn-primary" onClick={handleAddFileType}>
              + 新增類型
            </button>
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>啟用</th>
              <th style={{ width: '100px' }}>副檔名</th>
              <th style={{ width: '100px' }}>讀取方式</th>
              <th style={{ width: '80px' }}>類型</th>
              <th style={{ width: '80px' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {fileTypes.map((ft) => (
              <tr key={ft.extension}>
                <td>
                  <div
                    className={`toggle ${ft.enabled ? 'active' : ''}`}
                    onClick={() => handleToggleFileType(ft.extension)}
                  />
                </td>
                <td>
                  <code style={{ fontSize: '0.875rem' }}>{ft.extension}</code>
                </td>
                <td>
                  <span
                    className="stats-badge"
                    style={{
                      background: ft.readMode === 'office'
                        ? 'rgba(37, 99, 235, 0.1)'
                        : 'rgba(16, 185, 129, 0.1)',
                      color: ft.readMode === 'office' ? '#2563eb' : '#059669',
                    }}
                  >
                    {ft.readMode === 'office' ? 'Office' : '純文字'}
                  </span>
                </td>
                <td>
                  <span
                    className="stats-badge"
                    style={{
                      background: ft.isDefault
                        ? 'rgba(37, 99, 235, 0.1)'
                        : 'rgba(234, 179, 8, 0.1)',
                      color: ft.isDefault ? '#2563eb' : '#d97706',
                    }}
                  >
                    {ft.isDefault ? '預設' : '自訂'}
                  </span>
                </td>
                <td>
                  {!ft.isDefault && (
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteFileType(ft.extension)}
                    >
                      刪除
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {fileTypes.length === 0 && (
          <div className="empty-state">
            <p>尚無檔案類型，請點擊「新增類型」或「重設為預設」</p>
          </div>
        )}
      </div>

      {editingRule && (
        <RuleEditModal
          rule={editingRule}
          isNew={isCreating}
          onSave={handleSaveRule}
          onClose={() => {
            setEditingRule(null);
            setIsCreating(false);
          }}
        />
      )}
    </div>
  );
}
