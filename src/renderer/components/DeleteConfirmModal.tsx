import React from 'react';

interface Props {
  fileName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({ fileName, onConfirm, onCancel }: Props) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <h3 className="modal-title">確認刪除</h3>
          <button className="modal-close" onClick={onCancel}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <p>確定要刪除以下檔案嗎？</p>
          <p style={{ fontWeight: 500, marginTop: '0.5rem', wordBreak: 'break-all' }}>
            {fileName}
          </p>
          <p style={{ color: 'var(--danger-color)', marginTop: '1rem', fontSize: '0.875rem' }}>
            此操作無法復原！
          </p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            確定刪除
          </button>
        </div>
      </div>
    </div>
  );
}
