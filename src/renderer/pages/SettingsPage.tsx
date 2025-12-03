import React, { useState, useEffect } from 'react';
import { Rule } from '../types';
import { RuleEditModal } from '../components/RuleEditModal';

export function SettingsPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    const loadedRules = await window.electronAPI.getRules();
    setRules(loadedRules);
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
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>
          正則表達式說明
        </h3>
        <table className="table">
          <thead>
            <tr>
              <th>符號</th>
              <th>說明</th>
              <th>範例</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>\d</code></td>
              <td>任意數字 (0-9)</td>
              <td><code>\d{'{'}4{'}'}</code> 匹配 4 個數字</td>
            </tr>
            <tr>
              <td><code>[A-Z]</code></td>
              <td>大寫字母 A-Z</td>
              <td><code>[A-Z][12]</code> 匹配 A1, B2 等</td>
            </tr>
            <tr>
              <td><code>{'{'}<em>n</em>{'}'}</code></td>
              <td>精確匹配 n 次</td>
              <td><code>\d{'{'}8{'}'}</code> 匹配 8 個數字</td>
            </tr>
            <tr>
              <td><code>{'{'}<em>n,m</em>{'}'}</code></td>
              <td>匹配 n 到 m 次</td>
              <td><code>\d{'{'}3,4{'}'}</code> 匹配 3-4 個數字</td>
            </tr>
            <tr>
              <td><code>[-\s]?</code></td>
              <td>可選的分隔符</td>
              <td>匹配連字號、空格或無分隔</td>
            </tr>
            <tr>
              <td><code>[\u4e00-\u9fa5]</code></td>
              <td>中文字符範圍</td>
              <td>匹配任意中文字</td>
            </tr>
          </tbody>
        </table>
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
