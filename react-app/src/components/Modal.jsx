import { useEffect } from 'react';

export default function Modal({ show, onClose, children, maxWidth = 500 }) {
  useEffect(() => {
    if (show) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [show]);

  if (!show) return null;
  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(12, 18, 14, 0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 'clamp(0.75rem, 2vw, 1rem)' }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 14, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.25)', width: `min(${maxWidth}px, 95vw)`, maxHeight: '90vh', overflowY: 'auto', padding: 'clamp(18px,4vw,30px)', position: 'relative', animation: 'popIn 0.25s ease' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 12, right: 14, border: 'none', background: 'transparent', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)', lineHeight: 1 }}>&times;</button>
        {children}
      </div>
    </div>
  );
}
