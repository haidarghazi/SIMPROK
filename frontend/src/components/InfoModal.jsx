import React, { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export function InfoModal({ isOpen, title, children, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="info-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="info-modal-title" className="modal-title">
            {title}
          </h2>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Tutup dialog">
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          <button type="button" className="modal-action-btn" onClick={onClose}>
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
