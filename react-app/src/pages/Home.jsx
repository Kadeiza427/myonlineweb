import { useState, useEffect, useCallback } from 'react'
import ProductCard from '../components/ProductCard'
import ProductDetails from '../components/ProductDetails'
import { api } from '../api'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { navigate } from '../App'
import useResponsive from '../hooks/useResponsive'

const PER_PAGE = 10

export default function Home() {
  const [products, setProducts] = useState([])
  const [filtered, setFiltered] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(() => new URLSearchParams(window.location.search).get('category') || 'all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const { showToast } = useToast()
  const { isSmall, isTiny, isUltra } = useResponsive()

  useEffect(() => {
    const handler = () => {
      const cat = new URLSearchParams(window.location.search).get('category') || 'all'
      setCategory(cat)
    }
    window.addEventListener('popstate', handler)
    return () => window.removeEventListener('popstate', handler)
  }, [])

  const loadProducts = useCallback(async () => {
    setLoading(true)
    try {
      setProducts(await api.getProducts(category))
    } catch {
      showToast('Unable to load products right now.', 4000)
    } finally {
      setLoading(false)
    }
  }, [category, showToast])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  useEffect(() => {
    const q = query.trim().toLowerCase()
    setFiltered(products.filter((p) => {
      const catOk = category === 'all' || p.category?.toLowerCase() === category
      const nameOk = !q || p.name.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
      return catOk && nameOk
    }))
    setPage(1)
  }, [products, query, category])

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const sidePad = isUltra ? '9%' : isSmall ? '4%' : '5%'

  function filterCat(cat) {
    setCategory(cat)
    navigate(cat === 'all' ? '/' : `/?category=${encodeURIComponent(cat)}`)
  }

  return (
    <>
      <header
        id="hero"
        style={{
          background: 'linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5)),url(https://images.unsplash.com/photo-1486325212027-8081e485255e?q=80&w=1200) center/cover no-repeat',
          minHeight: isUltra ? 420 : 'clamp(200px,35vw,360px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'rgb(255, 255, 255)',
          textAlign: 'center',
          padding: `2rem ${sidePad}`
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.8rem,5vw,3rem)', letterSpacing: 2, textShadow: '0 2px 8px rgba(0,0,0,0.6)', marginBottom: 12 }}>G69 Kenya</h1>
          <p style={{ fontSize: 'clamp(0.8rem,2vw,1rem)', letterSpacing: 1, opacity: 0.9, maxWidth: 700 }}>
            YOUR TRUSTED STORE FOR I.T AND ELECTRONICS HARDWARE PARTS
          </p>
        </div>
      </header>

      <div style={{ background: 'var(--accent-dark)', color: 'rgb(255, 255, 255)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', fontSize: '0.82rem', fontWeight: 600 }}>
        {[
          'Free pickup at 60+ stations across Kenya',
          'Genuine products with warranty',
          '7-day returns and refunds',
          'Pay via M-Pesa, Airtel, Bank or on Delivery'
        ].map((s) => (
          <span
            key={s}
            style={{
              padding: '8px 18px',
              borderRight: isSmall ? 'none' : '1px solid rgba(255,255,255,0.25)',
              whiteSpace: isSmall ? 'normal' : 'nowrap',
              width: isSmall ? '100%' : 'auto',
              textAlign: 'center'
            }}
          >
            {s}
          </span>
        ))}
      </div>

      <section style={{ padding: `clamp(24px,5vw,50px) ${sidePad}`, textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(1.2rem,3vw,1.8rem)', marginBottom: 20, color: 'var(--primary)' }}>Available Products</h2>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 }}>
          {[
            ['all', 'All'],
            ['i.t hardware part', 'I.T Hardware Parts'],
            ['electronics hardware part', 'Electronics Hardware Parts']
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => filterCat(val)}
              style={{
                border: '1px solid var(--accent-dark)',
                background: category === val ? 'var(--accent-dark)' : 'var(--card-bg)',
                color: category === val ? 'rgb(255, 255, 255)' : 'var(--accent-dark)',
                padding: 'clamp(5px,1vw,8px) clamp(10px,2vw,16px)',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: 'clamp(0.8rem,1.5vw,0.95rem)'
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ background: 'var(--card-bg)', padding: 5, borderRadius: 50, display: 'flex', width: isSmall ? '100%' : 'min(420px,90%)', margin: '0 auto 24px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What are you looking for?"
            style={{ border: 'none', padding: 10, flex: 1, borderRadius: 50, outline: 'none', fontSize: 'clamp(0.85rem,1.5vw,1rem)', background: 'transparent', color: 'var(--text)' }}
          />
          <button className="btn-light-ui" style={{ padding: isTiny ? '8px 12px' : '8px 16px', borderRadius: 50 }}>
            Search
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '40px 0' }}>Loading products...</p>
        ) : pageItems.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '40px 0' }}>{query ? `No products found for "${query}".` : 'No products available yet.'}</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: isUltra ? 'repeat(auto-fit,minmax(300px,1fr))' : 'repeat(auto-fit,minmax(min(250px,100%),1fr))', gap: 'clamp(12px,2vw,20px)' }}>
            {pageItems.map((p) => <ProductCard key={p.id || p.name} product={p} onDetails={setSelected} />)}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 30 }}>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={pgBtn(false, page === 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button key={n} onClick={() => setPage(n)} style={pgBtn(page === n, false)}>{n}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={pgBtn(false, page === totalPages)}>Next</button>
          </div>
        )}
      </section>

      <section id="message-section" style={{ background: 'rgb(255,255,255)', padding: `clamp(36px,6vw,60px) ${sidePad}`, marginTop: 60, borderTop: '1px solid rgb(226,232,240)' }}>
        <div style={{ maxWidth: 740, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 24 }}>
            <span style={{ fontSize: '2.4rem', lineHeight: 1, flexShrink: 0 }}>Message</span>
            <div>
              <h2 style={{ fontSize: 'clamp(1.1rem,2.5vw,1.5rem)', color: 'var(--text)', marginBottom: 4 }}>Send Us a Message</h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Have a question, complaint, or suggestion? We will get back to you within 24 hours.</p>
            </div>
          </div>
          <MessageForm />
        </div>
      </section>

      <footer style={{ background: 'rgb(255,255,255)', color: 'var(--text-muted)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isUltra ? 'repeat(3, minmax(280px, 1fr))' : 'repeat(auto-fit,minmax(200px,1fr))', gap: 32, padding: `clamp(30px,5vw,50px) ${sidePad}` }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text)', marginBottom: 14 }}>
              <svg width="36" height="36" viewBox="0 0 42 42"><circle cx="21" cy="21" r="20" fill="rgb(34, 197, 94)" stroke="rgb(37, 99, 235)" strokeWidth="1.5" /><text x="21" y="26" textAnchor="middle" fontSize="13" fontWeight="bold" fontFamily="Segoe UI,sans-serif" fill="white">G69</text></svg>
              G69 Kenya
            </div>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-muted)' }}>Your trusted store for quality I.T and Electronics hardware products across Kenya.</p>
          </div>
          <div>
            <h4 style={{ color: 'var(--text)', fontSize: '1rem', marginBottom: 14, paddingBottom: 6, borderBottom: '2px solid var(--accent)', display: 'inline-block' }}>Contact Us</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-muted)', padding: 0 }}>
              <li>Nairobi CBD, Kenya</li>
              <li><a href="https://wa.me/254756936370" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>WhatsApp: +254 756 936 370</a></li>
              <li><a href="tel:+254714885485" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Call: +254 714 885 485</a></li>
              <li><a href="mailto:kgaza69@gmail.com" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>kgaza69@gmail.com</a></li>
              <li>Mon - Sat: 8:00am - 6:00pm</li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: 'var(--text)', fontSize: '1rem', marginBottom: 14, paddingBottom: 6, borderBottom: '2px solid var(--accent)', display: 'inline-block' }}>Follow Us</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', padding: 0 }}>
              {[
                ['https://www.facebook.com/g69kenya', 'Facebook: G69 Kenya'],
                ['https://www.instagram.com/g69kenya', 'Instagram: @g69kenya'],
                ['https://www.twitter.com/g69kenya', 'Twitter/X: @g69kenya'],
                ['https://www.youtube.com/@g69kenya', 'YouTube: G69 Kenya']
              ].map(([href, label]) => (
                <li key={href}><a href={href} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{label}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div style={{ background: 'rgb(248,250,252)', textAlign: 'center', padding: `16px ${sidePad}`, fontSize: '0.82rem', color: 'var(--text-muted)', borderTop: '1px solid rgb(226,232,240)' }}>
          © {new Date().getFullYear()} G69 Kenya. All rights reserved.
        </div>
      </footer>

      <ProductDetails product={selected} show={!!selected} onClose={() => setSelected(null)} />
    </>
  )
}

const pgBtn = (active, disabled) => ({
  border: '1px solid var(--accent-dark)',
  background: active ? 'var(--accent-dark)' : 'var(--card-bg)',
  color: active ? 'rgb(255, 255, 255)' : 'var(--accent-dark)',
  padding: '7px 14px',
  borderRadius: 6,
  cursor: disabled ? 'default' : 'pointer',
  fontWeight: 'bold',
  opacity: disabled ? 0.4 : 1
})

function MessageForm() {
  const { user } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setStatus('')
    setLoading(true)
    try {
      await api.sendMessage({ name, email, text })
      setStatus('Message sent successfully.')
      setText('')
      api.trackActivity({ name, email, action: 'message_sent' }).catch(() => {})
    } catch {
      setStatus('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inp = { padding: '11px 14px', border: '1px solid rgb(203,213,225)', borderRadius: 8, fontSize: '0.95rem', background: 'rgb(255,255,255)', color: 'var(--text)', width: '100%', boxSizing: 'border-box' }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input style={{ ...inp, flex: 1, minWidth: 'min(200px,100%)' }} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input style={{ ...inp, flex: 1, minWidth: 'min(200px,100%)' }} type="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <textarea style={{ ...inp, resize: 'vertical' }} placeholder="Write your message here..." rows={4} value={text} onChange={(e) => setText(e.target.value)} required />
      <button className="btn-primary-ui" type="submit" disabled={loading} style={{ padding: 12, borderRadius: 8, fontSize: '1rem' }}>
        {loading ? 'Sending...' : 'Send Message'}
      </button>
      {status && <p style={{ fontSize: '0.88rem', textAlign: 'center', fontWeight: 600, color: status.startsWith('Message sent') ? 'rgb(30,132,73)' : 'var(--danger)' }}>{status}</p>}
    </form>
  )
}
