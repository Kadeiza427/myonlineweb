import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import AuthModal from './AuthModal'
import { navigate } from '../App'

export default function Navbar({ onOpenNotif, notifBadge, ordersBadge, onOrdersBadgeClear }) {
  const { user } = useAuth()
  const { itemCount } = useCart()
  const [showAuth, setShowAuth] = useState(false)
  const [authTab, setAuthTab] = useState('login')
  const [catOpen, setCatOpen] = useState(false)

  function openAuth(tab = 'login') {
    setAuthTab(tab)
    setShowAuth(true)
  }

  function go(to) {
    navigate(to)
  }

  return (
    <>
      <nav
        style={{
          background: 'rgb(255,255,255)',
          padding: '0.5rem 5%',
          minHeight: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: 'var(--text)',
          position: 'sticky',
          top: 0,
          zIndex: 500,
          gap: '1rem',
          flexWrap: 'wrap',
          borderBottom: '1px solid rgb(226,232,240)',
          boxShadow: '0 2px 14px rgba(15,23,42,0.08)'
        }}
      >
        <div
          onClick={() => go('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: 'clamp(1rem,2vw,1.3rem)',
            letterSpacing: 1,
            flexShrink: 0,
            color: 'var(--text)'
          }}
        >
          <svg width="38" height="38" viewBox="0 0 42 42">
            <circle cx="21" cy="21" r="20" fill="rgb(34, 197, 94)" stroke="rgb(37, 99, 235)" strokeWidth="1.5" />
            <text x="21" y="26" textAnchor="middle" fontSize="13" fontWeight="bold" fontFamily="Segoe UI,sans-serif" fill="white">
              G69
            </text>
          </svg>
          G69 Kenya
        </div>

        <ul
          style={{
            display: 'flex',
            gap: 'clamp(0.6rem,2vw,1.2rem)',
            listStyle: 'none',
            alignItems: 'center',
            flexWrap: 'wrap',
            padding: 0
          }}
        >
          <li>
            <button onClick={() => go('/')} style={linkBtn}>
              Home
            </button>
          </li>
          <li style={{ position: 'relative' }}>
            <button onClick={() => setCatOpen((o) => !o)} style={linkBtn}>
              Category
            </button>
            {catOpen && (
              <ul
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  background: 'rgb(255,255,255)',
                  border: '1px solid rgb(226,232,240)',
                  borderRadius: 6,
                  padding: '0.5rem 0',
                  minWidth: 220,
                  zIndex: 600,
                  boxShadow: '0 8px 24px rgba(15,23,42,0.14)',
                  listStyle: 'none'
                }}
              >
                {[
                  ['i.t hardware part', 'I.T Hardware Parts'],
                  ['electronics hardware part', 'Electronics Hardware Parts']
                ].map(([val, label]) => (
                  <li key={val}>
                    <button
                      onClick={() => {
                        go(`/?category=${encodeURIComponent(val)}`)
                        setCatOpen(false)
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '0.5rem 1rem',
                        color: 'var(--text)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.95rem',
                        textAlign: 'left'
                      }}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
          <li>
            <button onClick={() => go('/cart')} style={linkBtn}>
              Cart {itemCount > 0 && <span style={badge}>{itemCount}</span>}
            </button>
          </li>
          {user && (
            <>
              <li>
                <button
                  onClick={() => {
                    onOrdersBadgeClear?.()
                    go('/profile')
                  }}
                  style={linkBtn}
                >
                  My Orders {ordersBadge && <span style={badge}>!</span>}
                </button>
              </li>
              <li>
                <button onClick={onOpenNotif} style={linkBtn}>
                  Notifications {notifBadge && <span style={badge}>!</span>}
                </button>
              </li>
            </>
          )}
          <li>
            <button
              onClick={() => {
                go('/')
                setTimeout(() => document.getElementById('message-section')?.scrollIntoView({ behavior: 'smooth' }), 100)
              }}
              style={linkBtn}
            >
              Message Us
            </button>
          </li>
        </ul>

        <button
          className="btn-primary-ui"
          onClick={() => (user ? go('/profile') : openAuth('login'))}
          style={{
            padding: 'clamp(7px,1.2vw,10px) clamp(12px,2vw,20px)',
            borderRadius: 20,
            whiteSpace: 'nowrap',
            fontSize: 'clamp(0.8rem,1.3vw,0.95rem)',
            flexShrink: 0
          }}
        >
          {user ? user.name : 'Account'}
        </button>
      </nav>

      <AuthModal show={showAuth} onClose={() => setShowAuth(false)} defaultTab={authTab} />
    </>
  )
}

const linkBtn = {
  background: 'none',
  border: 'none',
  color: 'var(--text)',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: 'clamp(0.82rem,1.5vw,1rem)',
  whiteSpace: 'nowrap',
  padding: '4px 0'
}

const badge = {
  background: 'var(--danger)',
  borderRadius: '50%',
  padding: '1px 6px',
  fontSize: '0.75rem',
  marginLeft: 3,
  fontWeight: 'bold'
}
