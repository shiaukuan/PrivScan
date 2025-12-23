import React from 'react';

interface Props {
  fileNames: string[];
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({ fileNames, onConfirm, onCancel }: Props) {
  const isBatch = fileNames.length > 1;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h3 className="modal-title">{isBatch ? '確認批量刪除' : '確認刪除'}</h3>
          <button className="modal-close" onClick={onCancel}>
            ×
          </button>
        </div>
        <div className="modal-body">
          {isBatch ? (
            <>
              <p>確定要刪除以下 {fileNames.length} 個檔案嗎？</p>
              <div style={{
                maxHeight: '200px',
                overflowY: 'auto',
                marginTop: '0.5rem',
                padding: '0.5rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '4px'
              }}>
                {fileNames.map((name, index) => (
                  <p key={index} style={{
                    fontWeight: 500,
                    wordBreak: 'break-all',
                    marginBottom: '0.25rem'
                  }}>
                    {name}
                  </p>
                ))}
              </div>
            </>
          ) : (
            <>
              <p>確定要刪除以下檔案嗎？</p>
              <p style={{ fontWeight: 500, marginTop: '0.5rem', wordBreak: 'break-all' }}>
                {fileNames[0]}
              </p>
            </>
          )}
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
