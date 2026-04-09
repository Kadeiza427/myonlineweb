import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import OrderTracker from '../components/OrderTracker';
import { navigate } from '../App';
import useResponsive from '../hooks/useResponsive';

function validatePassword(password) {
  if (password.length < 8) return 'New password must be at least 8 characters.';
  if (!/[a-z]/.test(password)) return 'New password must include at least one lowercase letter.';
  if (!/[A-Z]/.test(password)) return 'New password must include at least one uppercase letter.';
  if (!/\d/.test(password)) return 'New password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'New password must include at least one special character.';
  return '';
}

export default function Profile() {
  const { user, logout, wishlist, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const [showOrders, setShowOrders] = useState(false);
  const [messages, setMessages] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [tab, setTab] = useState('wishlist');
  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');
  const [cpMsg, setCpMsg] = useState('');
  const [cpOk, setCpOk] = useState(false);
  const { isSmall, isUltra } = useResponsive();

  if (!user) {
    navigate('/');
    return null;
  }

  async function loadMessages() {
    try {
      const all = await api.myMessages(user.email);
      setMessages(all.filter((m) => !m.isSystem));
      setNotifs(all.filter((m) => m.isSystem));
    } catch {
      showToast('Could not load messages.', 3000);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setCpMsg('');
    setCpOk(false);
    if (cpNew !== cpConfirm) {
      setCpMsg('New passwords do not match.');
      return;
    }
    const passwordError = validatePassword(cpNew);
    if (passwordError) {
      setCpMsg(passwordError);
      return;
    }
    try {
      await api.changePassword({
        email: user.email,
        currentPassword: cpCurrent,
        newPassword: cpNew,
        current_password: cpCurrent,
        new_password: cpNew,
      });
      setCpOk(true);
      setCpMsg('Password updated successfully.');
      setCpCurrent('');
      setCpNew('');
      setCpConfirm('');
    } catch (ex) {
      setCpMsg(ex.message);
    }
  }

  const tabStyle = (t) => ({
    padding: '8px 16px',
    border: 'none',
    borderBottom: `3px solid ${tab === t ? 'var(--accent-dark)' : 'transparent'}`,
    background: 'none',
    fontWeight: 600,
    cursor: 'pointer',
    color: tab === t ? 'var(--primary-strong)' : 'var(--text-muted)',
    fontSize: '0.9rem',
  });
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid var(--line)',
    borderRadius: 7,
    fontSize: '0.95rem',
    marginBottom: 10,
    boxSizing: 'border-box',
  };

  return (
    <div style={{ maxWidth: isUltra ? 760 : 520, margin: '40px auto', padding: `0 ${isSmall ? '4%' : '5%'}` }}>
      <h2 style={{ color: 'var(--primary-strong)', marginBottom: 20 }}>My Profile</h2>

      <div style={{ background: 'var(--card-bg)', borderRadius: 14, boxShadow: '0 4px 16px rgba(0,0,0,0.08)', padding: isSmall ? 18 : 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: isSmall ? 'wrap' : 'nowrap' }}>
          <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4c8c32&color=fff&size=88`} alt="avatar" style={{ width: 72, height: 72, borderRadius: '50%', border: '3px solid var(--accent-dark)' }} />
          <div>
            <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>{user.name}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{user.email}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{user.phone}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          <button onClick={() => setShowOrders(true)} style={{ flex: 1, padding: '9px 12px', background: 'var(--success-soft)', color: 'var(--success)', border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' }}>Track My Orders</button>
          <button onClick={() => { setTab('notifs'); loadMessages(); }} style={{ flex: 1, padding: '9px 12px', background: 'rgb(227, 242, 253)', color: 'rgb(21, 101, 192)', border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' }}>Notifications</button>
        </div>
        <button onClick={() => { logout(); navigate('/'); }} style={{ width: '100%', padding: 11, background: 'var(--danger-soft)', color: 'var(--danger)', border: 'none', borderRadius: 8, fontWeight: 'bold', fontSize: '0.95rem', cursor: 'pointer' }}>Logout</button>
      </div>

      <div style={{ display: 'flex', borderBottom: '1px solid var(--line-soft)', marginBottom: 16, overflowX: 'auto' }}>
        {[['wishlist', 'Wishlist'], ['messages', 'Messages'], ['notifs', 'Notifications'], ['password', 'Password']].map(([t, label]) => (
          <button key={t} style={tabStyle(t)} onClick={() => { setTab(t); if (t === 'messages' || t === 'notifs') loadMessages(); }}>{label}</button>
        ))}
      </div>

      {tab === 'wishlist' && (
        wishlist.length === 0
          ? <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No saved items yet.</p>
          : wishlist.map((w) => (
              <div key={w.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid rgb(240, 240, 240)' }}>
                <img src={w.image || ''} alt={w.name} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>{w.name}</p>
                  <p style={{ fontSize: '0.82rem', color: 'var(--accent-dark)', fontWeight: 'bold' }}>KSh {Number(w.price).toLocaleString()}</p>
                </div>
                <button onClick={() => toggleWishlist(w)} style={{ background: 'none', border: 'none', color: 'rgb(170, 170, 170)', cursor: 'pointer', fontSize: '1rem' }}>x</button>
              </div>
            ))
      )}

      {tab === 'messages' && (
        messages.length === 0
          ? <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No messages sent yet.</p>
          : messages.map((m) => (
              <div key={m.id} style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 10, padding: '10px 14px', marginBottom: 10 }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 5 }}>{new Date(m.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <p style={{ fontSize: '0.85rem', marginBottom: 6 }}>Message: {m.text}</p>
                {m.reply ? <p style={{ fontSize: '0.85rem', color: 'var(--success)', background: 'var(--success-soft)', borderRadius: 6, padding: '6px 10px' }}>Reply: {m.reply}</p>
                  : <p style={{ fontSize: '0.82rem', color: 'rgb(245, 127, 23)' }}>Awaiting reply...</p>}
              </div>
            ))
      )}

      {tab === 'notifs' && (
        notifs.length === 0
          ? <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No notifications yet.</p>
          : notifs.map((n) => (
              <div key={n.id} style={{ background: 'var(--success-soft)', border: '1px solid var(--accent-dark)', borderRadius: 10, padding: '10px 14px', marginBottom: 10 }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--accent-dark)', fontWeight: 600, marginBottom: 5 }}>G69 Kenya - {new Date(n.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--primary-strong)', fontWeight: 500 }}>{n.text}</p>
              </div>
            ))
      )}

      {tab === 'password' && (
        <form onSubmit={handleChangePassword}>
          <input style={inputStyle} type="password" placeholder="Current password" value={cpCurrent} onChange={(e) => setCpCurrent(e.target.value)} required />
          <input style={inputStyle} type="password" placeholder="New password" value={cpNew} onChange={(e) => setCpNew(e.target.value)} required />
          <input style={inputStyle} type="password" placeholder="Confirm new password" value={cpConfirm} onChange={(e) => setCpConfirm(e.target.value)} required />
          {cpMsg && <p style={{ fontSize: '0.85rem', color: cpOk ? 'var(--success)' : 'var(--danger)', marginBottom: 8 }}>{cpMsg}</p>}
          <button className="btn-primary-ui" type="submit" style={{ width: '100%', padding: 11, borderRadius: 8 }}>Update Password</button>
        </form>
      )}

      <OrderTracker show={showOrders} onClose={() => setShowOrders(false)} />
    </div>
  );
}
