import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import useResponsive from '../hooks/useResponsive';

export default function ProductCard({ product, onDetails }) {
  const { addToCart }          = useCart();
  const { toggleWishlist, inWishlist } = useAuth();
  const { isSmall } = useResponsive();
  const img = (product.images?.[0]) || product.image || 'https://via.placeholder.com/300?text=Product';
  const oos = product.available === false;
  const wished = inWishlist(product.name);

  function priceBlock() {
    const has = product.originalPrice && product.originalPrice > product.price;
    const pct = has ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
    return (
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
        {has && <span style={{ fontSize: '0.85rem', color: 'rgb(170, 170, 170)', textDecoration: 'line-through' }}>KSh {Number(product.originalPrice).toLocaleString()}</span>}
        <span style={{ fontSize: '1rem', color: 'var(--accent-dark)', fontWeight: 'bold' }}>KSh {Number(product.price).toLocaleString()}</span>
        {has && <span style={{ background: 'var(--warning-soft)', color: 'var(--warning)', borderRadius: 10, padding: '2px 8px', fontSize: '0.75rem', fontWeight: 'bold' }}>-{pct}% OFF</span>}
      </div>
    );
  }

  return (
    <article style={{ background: 'var(--card-bg)', padding: 'clamp(12px,2vw,20px)', borderRadius: 10, boxShadow: '0 4px 6px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', opacity: oos ? 0.82 : 1 }}>
      <div style={{ position: 'relative' }}>
        <img src={img} alt={product.name} style={{ width: '100%', height: isSmall ? 156 : 180, objectFit: 'cover', borderRadius: 10, marginBottom: 12, filter: oos ? 'grayscale(60%)' : 'none' }} />
        {oos && <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', background: 'rgba(0,0,0,0.55)', color: 'rgb(255, 255, 255)', fontSize: '0.88rem', fontWeight: 'bold', padding: '6px 14px', borderRadius: 20, whiteSpace: 'nowrap' }}>🚫 Out of Stock</div>}
        <button onClick={() => toggleWishlist(product)} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: 32, height: 32, fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: wished ? 'var(--danger)' : 'rgb(170, 170, 170)' }}>
          {wished ? '❤' : '♡'}
        </button>
      </div>
      <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 'bold', marginBottom: 8, background: oos ? 'var(--danger-soft)' : 'var(--success-soft)', color: oos ? 'var(--danger)' : 'var(--success)' }}>
        {oos ? 'Out of Stock' : 'Available'}
      </span>
      <h3 style={{ fontSize: 'clamp(0.9rem,1.5vw,1.05rem)', marginBottom: 4 }}>{product.name}</h3>
      {priceBlock()}
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <button className="btn-blue-ui" onClick={() => onDetails(product)} style={{ flex: 1, padding: '8px 6px', borderRadius: 6, fontSize: 'clamp(0.78rem,1.3vw,0.88rem)' }}>Details</button>
        <button onClick={() => { if (!oos) addToCart(product); }} disabled={oos}
          className="btn-primary-ui"
          style={{ flex: 1, padding: '8px 6px', borderRadius: 6, fontSize: 'clamp(0.78rem,1.3vw,0.88rem)', opacity: oos ? 0.4 : 1 }}>
          Add to Cart
        </button>
      </div>
      {oos && <p style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: 6, textAlign: 'center' }}>🕐 Currently unavailable — check back soon</p>}
    </article>
  );
}

