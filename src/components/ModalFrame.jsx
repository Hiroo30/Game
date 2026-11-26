import React, { useEffect } from 'react';
import { sfx } from '../audio/sfx.js';

export function ModalFrame({
  title,
  icon = null,
  subtitle = null,
  onClose,
  children,
  maxWidth = 740,
  headerStyle = null,
  rightSlot = null,
  noHeader = false,
  cardClassName = '',
  variant = 'modal',
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        sfx.play('close');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleClose = () => {
    sfx.play('close');
    onClose?.();
  };

  const headerContent = !noHeader && (
    <div className="modal-header" style={headerStyle || undefined}>
      <div style={{ minWidth: 0 }}>
        <h2 className="modal-title">
          {icon && <span aria-hidden="true">{icon}</span>}
          <span>{title}</span>
        </h2>
        {subtitle && (
          <p className="card-meta" style={{ marginTop: 2 }}>
            {subtitle}
          </p>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {rightSlot}
        {onClose && (
          <button
            type="button"
            className="modal-close-btn"
            onClick={handleClose}
            aria-label={`Tutup ${title}`}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );

  if (variant === 'dock') {
    return (
      <section
        className={`dock-sheet ${cardClassName}`.trim()}
        role="dialog"
        aria-modal="false"
        aria-label={title}
        style={{ width: `min(${maxWidth}px, calc(100vw - 24px))` }}
      >
        {headerContent}
        <div className="modal-body">{children}</div>
      </section>
    );
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className={`modal-card ${cardClassName}`.trim()} style={{ maxWidth: `${maxWidth}px` }}>
        {headerContent}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export default ModalFrame;
