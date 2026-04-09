import { useState } from 'react'
import Modal from './Modal'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { api } from '../api'

const STATIONS = [
  'Nairobi CBD', 'Westlands', 'Eastleigh', 'Kasarani', 'Embakasi', 'Langata', 'Karen', 'Kikuyu', 'Ruiru', 'Thika',
  'Nyeri', 'Muranga', 'Kirinyaga', 'Nyandarua', 'Karatina', 'Kerugoya', 'Othaya', 'Sagana',
  'Nakuru', 'Eldoret', 'Kericho', 'Bomet', 'Naivasha', 'Narok', 'Kitale', 'Iten', 'Kapenguria', 'Lodwar', 'Kabarnet',
  'Kisumu', 'Kakamega', 'Bungoma', 'Busia', 'Vihiga', 'Mumias', 'Webuye', 'Siaya', 'Homa Bay', 'Migori', 'Kisii', 'Nyamira',
  'Meru', 'Embu', 'Machakos', 'Kitui', 'Makueni', 'Isiolo', 'Marsabit', 'Tharaka Nithi', 'Chuka',
  'Mombasa', 'Kilifi', 'Malindi', 'Kwale', 'Lamu', 'Taita Taveta', 'Voi', 'Ukunda', 'Diani',
  'Garissa', 'Wajir', 'Mandera'
]

export default function CheckoutWizard({ show, onClose }) {
  const { user } = useAuth()
  const { cart, total, clearCart } = useCart()
  const { showToast } = useToast()
  const [step, setStep] = useState(1)
  const [pickup, setPickup] = useState('')
  const [method, setMethod] = useState('')
  const [mpesa, setMpesa] = useState('')
  const [airtel, setAirtel] = useState('')
  const [bank, setBank] = useState('')
  const [acct, setAcct] = useState('')
  const [loading, setLoading] = useState(false)

  const methodLabels = { mpesa: 'M-Pesa', airtel: 'Airtel Money', bank: 'Bank Transfer', cod: 'Pay on Delivery' }

  async function placeOrder() {
    if (!method) { alert('Please select a payment method.'); return }
    if (method === 'mpesa' && !mpesa.trim()) { alert('Enter your M-Pesa number.'); return }
    if (method === 'airtel' && !airtel.trim()) { alert('Enter your Airtel Money number.'); return }
    if (method === 'bank' && (!bank || !acct.trim())) { alert('Select bank and enter account number.'); return }
    setLoading(true)
    try {
      await api.placeOrder({
        user: { name: user.name, email: user.email, phone: user.phone },
        items: cart.map((c) => ({ name: c.name, qty: c.qty, price: c.price })),
        total,
        pickup,
        payment: methodLabels[method]
      })
      api.trackActivity({
        name: user.name,
        email: user.email,
        action: 'order_placed',
        detail: `KSh ${total.toLocaleString()} via ${methodLabels[method]} - pickup: ${pickup}`
      }).catch(() => {})
      clearCart()
      onClose()
      showToast(`Order placed. Pickup: ${pickup} | Payment: ${methodLabels[method]} | KSh ${total.toLocaleString()}`, 8000)
      setStep(1)
      setPickup('')
      setMethod('')
    } catch (e) {
      showToast(e.message, 4000)
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid var(--line)',
    borderRadius: 8,
    fontSize: '0.95rem',
    marginBottom: 12,
    boxSizing: 'border-box',
    background: 'var(--card-bg)',
    color: 'var(--text)'
  }

  return (
    <Modal show={show} onClose={onClose} maxWidth={520}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
        {[1, 2].map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < 1 ? 'none' : 1 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '0.9rem',
                background: step > s ? 'var(--primary-strong)' : step === s ? 'var(--accent-dark)' : 'var(--line)',
                color: step >= s ? 'rgb(255, 255, 255)' : 'var(--text-muted)'
              }}
            >
              {step > s ? 'OK' : s}
            </div>
            {i < 1 && <div style={{ flex: 1, height: 3, background: step > 1 ? 'var(--accent-dark)' : 'var(--line)' }} />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <>
          <h3 style={{ color: 'var(--primary-strong)', marginBottom: 6 }}>Choose Pickup Station</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 16 }}>Select where you'll collect your order.</p>
          <select value={pickup} onChange={(e) => setPickup(e.target.value)} style={inputStyle}>
            <option value="">-- Select a station --</option>
            {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {pickup && (
            <div style={{ background: 'var(--success-soft)', border: '1px solid var(--accent-dark)', borderRadius: 8, padding: '9px 14px', fontSize: '0.9rem', color: 'var(--success)', marginBottom: 12 }}>
              Selected: <strong>{pickup}</strong>
            </div>
          )}
          <button
            className="btn-primary-ui"
            onClick={() => { if (!pickup) { alert('Please select a pickup station.'); return } setStep(2) }}
            style={{ width: '100%', padding: 12, borderRadius: 8, fontSize: '1rem' }}
          >
            Next: Payment
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h3 style={{ color: 'var(--primary-strong)', marginBottom: 6 }}>Payment Method</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 16 }}>Choose how you would like to pay.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16 }}>
            {['mpesa', 'airtel', 'bank', 'cod'].map((m) => (
              <label
                key={m}
                onClick={() => setMethod(m)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  border: `2px solid ${method === m ? 'rgb(76, 140, 50)' : 'rgb(224, 224, 224)'}`,
                  borderRadius: 10,
                  padding: '12px 14px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.92rem',
                  background: method === m ? 'rgb(240, 250, 240)' : 'transparent'
                }}
              >
                <input type="radio" name="payMethod" value={m} checked={method === m} onChange={() => setMethod(m)} style={{ accentColor: 'rgb(76, 140, 50)' }} />
                {methodLabels[m]}
              </label>
            ))}
          </div>
          {method === 'mpesa' && <input style={inputStyle} type="tel" placeholder="M-Pesa number e.g. 0712345678" value={mpesa} onChange={(e) => setMpesa(e.target.value)} />}
          {method === 'airtel' && <input style={inputStyle} type="tel" placeholder="Airtel Money number e.g. 0733123456" value={airtel} onChange={(e) => setAirtel(e.target.value)} />}
          {method === 'bank' && (
            <>
              <input style={inputStyle} placeholder="Bank name" value={bank} onChange={(e) => setBank(e.target.value)} />
              <input style={inputStyle} placeholder="Account number" value={acct} onChange={(e) => setAcct(e.target.value)} />
            </>
          )}
          {method === 'cod' && <p style={{ fontSize: '0.95rem', background: 'rgb(249, 249, 249)', borderRadius: 6, padding: '8px 10px', marginBottom: 8 }}>You will pay when your order arrives at your pickup station.</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
            <button onClick={() => setStep(1)} style={{ padding: '12px 18px', background: 'rgb(240, 240, 240)', color: 'rgb(26, 26, 26)', border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' }}>Back</button>
            <button className="btn-primary-ui" onClick={placeOrder} disabled={loading} style={{ flex: 1, minWidth: 180, padding: 12, borderRadius: 8, fontSize: '1rem' }}>
              {loading ? 'Placing...' : 'Place Order'}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
