import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import CheckoutWizard from '../components/CheckoutWizard';
import AuthModal from '../components/AuthModal';
import { navigate } from '../App';
import useResponsive from '../hooks/useResponsive';

export default function Cart() {
  const { cart, changeQty, removeFromCart, total } = useCart();
  const { user } = useAuth();
  const [showCheckout, setShowCheckout] = useState(false);
  const [showAuth,     setShowAuth]     = useState(false);
  const { isSmall, isUltra } = useResponsive();

  function handleCheckout() {
    if (!user) { setShowAuth(true); return; }
    setShowCheckout(true);
  }

  if (cart.length === 0) return (
    <div style={{ textAlign: 'center', padding: '80px 5%' }}>
      <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: 20 }}>🛒 Your cart is empty.</p>
      <button className="btn-blue-ui" onClick={() => navigate('/')} style={{ padding: '10px 24px', borderRadius: 8 }}>Browse Products</button>
    </div>
  );

  return (
    <div style={{ maxWidth: isUltra ? 860 : 600, margin: '40px auto', padding: `0 ${isSmall ? '4%' : '5%'}` }}>
      <h2 style={{ color: 'var(--primary-strong)', marginBottom: 20 }}>Your Cart</h2>
      {cart.map(item => (
        <div key={item.name} style={{ display: 'flex', alignItems: isSmall ? 'flex-start' : 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line-soft)', flexWrap: isSmall ? 'wrap' : 'nowrap' }}>
          <img src={(item.images?.[0]) || item.image || ''} alt={item.name} style={{ width: isSmall ? 52 : 60, height: isSmall ? 52 : 60, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: '0.9rem' }}>
            <p style={{ marginBottom: 3 }}>{item.name}</p>
            {item.originalPrice && item.originalPrice > item.price
              ? <p><span style={{ fontSize: '0.8rem', color: 'rgb(170, 170, 170)', textDecoration: 'line-through' }}>KSh {Number(item.originalPrice).toLocaleString()}</span> <span style={{ color: 'var(--accent-dark)', fontWeight: 'bold' }}>KSh {Number(item.price).toLocaleString()}</span> × {item.qty}</p>
              : <p style={{ color: 'var(--accent-dark)', fontWeight: 'bold' }}>KSh {Number(item.price).toLocaleString()} × {item.qty}</p>
            }
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => changeQty(item.name, -1)} style={{ width: 26, height: 26, border: '1px solid var(--accent-dark)', background: 'var(--card-bg)', color: 'var(--accent-dark)', borderRadius: 4, cursor: 'pointer', fontWeight: 'bold' }}>-</button>
            <span style={{ fontWeight: 'bold', minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
            <button onClick={() => changeQty(item.name, 1)}  style={{ width: 26, height: 26, border: '1px solid var(--accent-dark)', background: 'var(--card-bg)', color: 'var(--accent-dark)', borderRadius: 4, cursor: 'pointer', fontWeight: 'bold' }}>+</button>
          </div>
          <button onClick={() => removeFromCart(item.name)} style={{ background: 'none', border: 'none', color: 'var(--danger)', fontSize: '1rem', cursor: 'pointer', padding: 4 }}>✕</button>
        </div>
      ))}
      <div style={{ textAlign: 'right', marginTop: 16, fontSize: '1.1rem', color: 'var(--primary-strong)', fontWeight: 'bold' }}>
        Total: KSh {total.toLocaleString()}
      </div>
      {!user && (
        <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgb(239, 246, 255)', border: '1px solid rgb(147, 197, 253)', borderRadius: 8, fontSize: '0.88rem', color: 'rgb(30, 64, 175)' }}>
          ⚠ Please <button onClick={() => setShowAuth(true)} style={{ background: 'none', border: 'none', color: 'var(--accent-dark)', fontWeight: 'bold', cursor: 'pointer' }}>login</button> to place your order.
        </div>
      )}
      <button className="btn-primary-ui" onClick={handleCheckout} style={{ width: '100%', marginTop: 14, padding: 12, borderRadius: 8, fontSize: '1rem' }}>
        🛒 Order Now
      </button>
      <CheckoutWizard show={showCheckout} onClose={() => setShowCheckout(false)} />
      <AuthModal show={showAuth} onClose={() => setShowAuth(false)} defaultTab="login" />
    </div>
  );
}


