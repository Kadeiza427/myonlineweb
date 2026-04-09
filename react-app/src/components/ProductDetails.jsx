import { useState } from 'react';
import Modal from './Modal';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import useResponsive from '../hooks/useResponsive';

export default function ProductDetails({ product, show, onClose }) {
  const { addToCart }  = useCart();
  const { showToast }  = useToast();
  const { isSmall } = useResponsive();
  const [imgIdx, setImgIdx] = useState(0);
  const [showReturn, setShowReturn] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [returnCustom, setReturnCustom] = useState('');

  if (!product) return null;
  const imgs = (product.images?.length ? product.images : product.image ? [product.image] : []);

  function handleAddToCart() {
    addToCart(product);
    showToast(`✅ ${product.name} added to cart`, 2500);
    onClose();
  }

  const reasons = ['Wrong item received','Item not as described','Defective or not working','Damaged during delivery','Changed my mind','Incompatible with my device','Other'];

  return (
    <Modal show={show} onClose={onClose} maxWidth={500}>
      {/* Image carousel */}
      {imgs.length > 0 && (
        <div style={{ position: 'relative', marginBottom: 14 }}>
          <img src={imgs[imgIdx]} alt={product.name} style={{ width: '100%', height: isSmall ? 170 : 200, objectFit: 'cover', borderRadius: 10, display: 'block' }} />
          {imgs.length > 1 && (
            <>
              <button onClick={() => setImgIdx((imgIdx - 1 + imgs.length) % imgs.length)} style={{ position: 'absolute', top: '50%', left: 6, transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.45)', color: 'rgb(255, 255, 255)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: '1.1rem' }}>‹</button>
              <button onClick={() => setImgIdx((imgIdx + 1) % imgs.length)} style={{ position: 'absolute', top: '50%', right: 6, transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.45)', color: 'rgb(255, 255, 255)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: '1.1rem' }}>›</button>
              <div style={{ textAlign: 'center', marginTop: 6 }}>
                {imgs.map((_, i) => <span key={i} onClick={() => setImgIdx(i)} style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', margin: '0 3px', cursor: 'pointer', background: i === imgIdx ? 'var(--accent-dark)' : 'var(--line)' }} />)}
              </div>
            </>
          )}
        </div>
      )}

      <h3 style={{ color: 'var(--primary-strong)', marginBottom: 4 }}>{product.name}</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '4px 0 8px' }}>{product.category}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {product.originalPrice && product.originalPrice > product.price && (
          <span style={{ fontSize: '0.9rem', color: 'rgb(170, 170, 170)', textDecoration: 'line-through' }}>KSh {Number(product.originalPrice).toLocaleString()}</span>
        )}
        <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-dark)' }}>KSh {Number(product.price).toLocaleString()}</span>
        {product.originalPrice && product.originalPrice > product.price && (
          <span style={{ background: 'var(--warning-soft)', color: 'var(--warning)', borderRadius: 10, padding: '2px 8px', fontSize: '0.75rem', fontWeight: 'bold' }}>-{Math.round((1 - product.price / product.originalPrice) * 100)}% OFF</span>
        )}
      </div>

      <div style={{ marginBottom: 14, padding: '12px 14px', border: '1px solid rgb(191, 219, 254)', background: 'rgb(239, 246, 255)', borderRadius: 10 }}>
        <h4 style={{ color: 'var(--accent-dark)', marginBottom: 7, fontSize: '0.95rem' }}>What it does</h4>
        <p style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--primary-strong)' }}>{product.functions || 'No description available.'}</p>
      </div>

      <div style={{ marginBottom: 14, padding: '12px 14px', border: '1px solid rgb(187, 247, 208)', background: 'rgb(240, 253, 244)', borderRadius: 10 }}>
        <h4 style={{ color: 'rgb(22, 101, 52)', marginBottom: 7, fontSize: '0.95rem' }}>Warranty</h4>
        <p style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--primary-strong)' }}>{product.warranty || 'No warranty information available.'}</p>
      </div>

      <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--line-soft)' }}>
        <h4 style={{ color: 'var(--primary-strong)', marginBottom: 7, fontSize: '0.95rem' }}>🔄 Return Policy</h4>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>You may return this product within <strong>7 days</strong> of pickup if it does not meet your expectations.</p>
        <button className="btn-light-ui" onClick={() => setShowReturn(!showReturn)} style={{ marginTop: 8, padding: '8px 16px', borderRadius: 7, fontSize: '0.88rem' }}>
          🔄 {showReturn ? 'Hide Return Form' : 'Request a Return'}
        </button>
        {showReturn && (
          <div style={{ marginTop: 12, padding: 14, background: 'rgb(255, 248, 240)', borderRadius: 10, border: '1px solid rgb(255, 204, 128)' }}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 8 }}>Select reason:</p>
            {reasons.map(r => (
              <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer', padding: '5px 8px', borderRadius: 6 }}>
                <input type="radio" name="returnReason" value={r} checked={returnReason === r} onChange={() => setReturnReason(r)} style={{ accentColor: 'var(--warning)' }} /> {r}
              </label>
            ))}
            <textarea value={returnCustom} onChange={e => setReturnCustom(e.target.value)} placeholder="Additional details..." rows={2} style={{ width: '100%', padding: '9px 12px', border: '1px solid rgb(255, 183, 77)', borderRadius: 7, fontSize: '0.88rem', resize: 'vertical', marginTop: 8, boxSizing: 'border-box' }} />
            <button className="btn-light-ui" onClick={() => { if (!returnReason) { alert('Please select a reason.'); return; } alert(`Return request noted for: ${product.name}\nReason: ${returnReason}`); setShowReturn(false); setReturnReason(''); setReturnCustom(''); }}
              style={{ width: '100%', padding: 10, borderRadius: 7, fontSize: '0.95rem', marginTop: 8 }}>
              Submit Return Request
            </button>
          </div>
        )}
      </div>

      <button className="btn-primary-ui" onClick={handleAddToCart} style={{ width: '100%', marginTop: 8, padding: 11, borderRadius: 8, fontSize: '1rem' }}>
        Add to Cart
      </button>
    </Modal>
  );
}



