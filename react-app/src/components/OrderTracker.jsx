import { useState } from 'react';
import Modal from './Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import useResponsive from '../hooks/useResponsive';

const STEPS = ['pending','confirmed','approved','delivered'];
const STATUS_LABELS = { pending:'Pending', confirmed:'Confirmed', approved:'Approved', delivered:'Delivered', cancelled:'Cancelled' };
const STATUS_ICONS  = { pending:'⏳', confirmed:'✅', approved:'📦', delivered:'🏠', cancelled:'❌' };

export default function OrderTracker({ show, onClose }) {
  const { user }      = useAuth();
  const { showToast } = useToast();
  const { isSmall } = useResponsive();
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnOrder, setReturnOrder]         = useState(null);
  const [returnReason, setReturnReason]       = useState('');
  const [returnCustom, setReturnCustom]       = useState('');

  async function load() {
    if (!user) return;
    setLoading(true);
    try { setOrders(await api.myOrders(user.email)); }
    catch { showToast('Could not load orders.', 3000); }
    finally { setLoading(false); }
  }

  // load when modal opens
  if (show && orders.length === 0 && !loading) load();

  async function cancelOrder(orderId) {
    if (!confirm('Cancel this order? This cannot be undone.')) return;
    try {
      await api.cancelOrder(orderId, user.email);
      showToast('✅ Cancellation submitted. You will be notified via email, SMS and notifications.', 6000);
      api.trackActivity({ name: user.name, email: user.email, action: 'order_cancelled', detail: `Order #${orderId}` }).catch(() => {});
      load();
    } catch (e) { showToast(e.message, 4000); }
  }

  async function submitReturn(e) {
    e.preventDefault();
    if (!returnReason) { alert('Please select a reason.'); return; }
    try {
      await api.submitReturn({
        email: user.email,
        name: user.name,
        product: returnOrder.items.map((i) => i.name).join(', '),
        reason: returnReason,
        customReason: returnCustom,
        custom_reason: returnCustom,
      });
      showToast('✔ Return request submitted! We\'ll contact you within 24 hours.', 6000);
      setShowReturnModal(false); setReturnReason(''); setReturnCustom('');
    } catch (e) { showToast(e.message, 4000); }
  }

  const reasons = ['Wrong item received','Item not as described','Defective or not working','Damaged during delivery','Changed my mind','Other'];

  return (
    <>
      <Modal show={show} onClose={onClose} maxWidth={520}>
        <h3 style={{ color: 'var(--primary-strong)', marginBottom: 6 }}>📦 My Orders</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>Live status updates.</p>
        {loading && <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</p>}
        {!loading && orders.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px 0' }}>📦 No orders placed yet.</p>}
        {orders.map(o => {
          const st = o.status || 'pending';
          const isCancelled = st === 'cancelled';
          const activeStep  = isCancelled ? -1 : STEPS.indexOf(st);
          return (
            <div key={o.id} style={{ background: 'var(--bg-soft)', border: '1px solid var(--line)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary-strong)' }}>Order #{o.id}</span>
                <span style={{ fontSize: '0.78rem', fontWeight: 'bold', padding: '3px 10px', borderRadius: 20, background: { pending:'rgb(255, 248, 225)', confirmed:'rgb(227, 242, 253)', approved:'var(--success-soft)', delivered:'rgb(243, 229, 245)', cancelled:'var(--danger-soft)' }[st], color: { pending:'rgb(245, 127, 23)', confirmed:'rgb(21, 101, 192)', approved:'var(--success)', delivered:'rgb(106, 27, 154)', cancelled:'rgb(198, 40, 40)' }[st] }}>
                  {STATUS_ICONS[st]} {STATUS_LABELS[st]}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(o.createdAt || o.created_at).toLocaleDateString('en-KE', { day:'numeric', month:'short', year:'numeric' })}</span>
              </div>
              <p style={{ fontSize: '0.85rem', marginBottom: 4 }}>{(o.items||[]).map(i => `${i.name} ×${i.qty}`).join(', ')}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 6 }}>📍 {o.pickup||'—'} · 💳 {o.payment||'—'} · <strong>KSh {Number(o.total).toLocaleString()}</strong></p>
              {o.deliveryDate && <p style={{ fontSize: '0.82rem', color: 'var(--success)', marginBottom: 4 }}>📅 Expected: <strong>{o.deliveryDate}</strong></p>}
              {o.adminNote && <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', background: 'rgb(255, 248, 225)', borderRadius: 6, padding: '5px 8px', marginBottom: 8 }}>💬 {o.adminNote}</p>}

              {/* Progress tracker */}
              {isCancelled
                ? <div style={{ marginTop: 10, padding: '7px 12px', background: 'var(--danger-soft)', color: 'rgb(198, 40, 40)', borderRadius: 7, fontSize: '0.85rem', fontWeight: 'bold' }}>❌ This order was cancelled</div>
                : <div style={{ display: 'flex', alignItems: 'center', marginTop: 10, overflowX: 'auto', paddingBottom: 4 }}>
                    {STEPS.map((s, i) => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: isSmall ? 48 : 56 }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: i <= activeStep ? (i < activeStep ? 'var(--accent-dark)' : 'var(--primary-strong)') : 'var(--line)', color: i <= activeStep ? 'rgb(255, 255, 255)' : 'rgb(153, 153, 153)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 'bold', boxShadow: i === activeStep ? '0 0 0 3px rgba(76,140,50,0.25)' : 'none' }}>
                            {i < activeStep ? '✓' : i === activeStep ? STATUS_ICONS[s] : ''}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: i <= activeStep ? 'var(--primary-strong)' : 'var(--text-muted)', marginTop: 4, textAlign: 'center', whiteSpace: 'nowrap', fontWeight: i <= activeStep ? 600 : 400 }}>{STATUS_LABELS[s]}</div>
                        </div>
                        {i < STEPS.length - 1 && <div style={{ flex: 1, height: 3, background: i < activeStep ? 'var(--accent-dark)' : 'var(--line)', minWidth: 16, marginBottom: 18 }} />}
                      </div>
                    ))}
                  </div>
              }

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                {st === 'pending' && <button onClick={() => cancelOrder(o.id)} style={{ flex: 1, padding: '8px 12px', border: 'none', borderRadius: 7, fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer', background: 'var(--danger-soft)', color: 'rgb(198, 40, 40)' }}>❌ Cancel Order</button>}
                {st === 'delivered' && <button className="btn-light-ui" onClick={() => { setReturnOrder(o); setShowReturnModal(true); }} style={{ flex: 1, padding: '8px 12px', borderRadius: 7, fontSize: '0.85rem' }}>↩ Return / Refund</button>}
              </div>
            </div>
          );
        })}
        <button onClick={load} style={{ width: '100%', marginTop: 8, padding: '7px 16px', background: 'var(--bg-soft)', border: '1px solid var(--accent-dark)', color: 'var(--accent-dark)', borderRadius: 7, fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer' }}>⟳ Refresh</button>
      </Modal>

      {/* Return modal */}
      <Modal show={showReturnModal} onClose={() => setShowReturnModal(false)} maxWidth={460}>
        <h3 style={{ color: 'var(--primary-strong)', marginBottom: 14 }}>↩ Return / Refund Request</h3>
        {returnOrder && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 14 }}>Items: {returnOrder.items.map(i => i.name).join(', ')}</p>}
        <form onSubmit={submitReturn}>
          <p style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 8 }}>Reason for return:</p>
          {reasons.map(r => (
            <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer', padding: '5px 8px', borderRadius: 6 }}>
              <input type="radio" name="orderReturnReason" value={r} checked={returnReason === r} onChange={() => setReturnReason(r)} style={{ accentColor: 'var(--warning)' }} /> {r}
            </label>
          ))}
          <textarea value={returnCustom} onChange={e => setReturnCustom(e.target.value)} placeholder="Additional details..." rows={2} style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 7, fontSize: '0.9rem', resize: 'vertical', marginTop: 8, boxSizing: 'border-box' }} />
          <button className="btn-light-ui" type="submit" style={{ width: '100%', marginTop: 10, padding: 11, borderRadius: 8, fontSize: '1rem' }}>Submit Return Request</button>
        </form>
      </Modal>
    </>
  );
}


