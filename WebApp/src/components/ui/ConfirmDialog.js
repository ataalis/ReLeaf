import React, { useEffect, useRef } from 'react';
import i18n from '../../i18n';

// Tarayıcının window.confirm penceresi yerine kullanılan onay penceresi
const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = i18n.t('common.confirm'),
  cancelLabel = i18n.t('common.cancel'),
  danger = false,
  onConfirm,
  onCancel,
}) => {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const handleKey = (e) => e.key === 'Escape' && onCancel();
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-scrim"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-sm bg-surface rounded-2xl shadow-overlay p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-title-md text-ink">
          {title}
        </h2>
        {message && (
          <p id="confirm-message" className="mt-2 text-body text-ink-muted">
            {message}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="btn btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
