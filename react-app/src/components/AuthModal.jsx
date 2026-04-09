import { useEffect, useState } from 'react'
import Modal from './Modal'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api } from '../api'

export default function AuthModal({ show, onClose, defaultTab = 'login' }) {
  const [tab, setTab] = useState(defaultTab)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, signup } = useAuth()
  const { showToast } = useToast()

  const [loginInput, setLoginInput] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [sFirstName, setSFirstName] = useState('')
  const [sLastName, setSLastName] = useState('')
  const [sEmail, setSEmail] = useState('')
  const [sPhone, setSPhone] = useState('')
  const [sPass, setSPass] = useState('')
  const [sConf, setSConf] = useState('')
  const [fEmail, setFEmail] = useState('')
  const [fDone, setFDone] = useState(false)

  useEffect(() => {
    if (!show) return
    setTab(defaultTab)
    setErr('')
    setLoading(false)
    setFDone(false)
  }, [show, defaultTab])

  async function handleLogin(e) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      await login(loginInput, loginPass)
      showToast('Logged in successfully.', 3000)
      onClose()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSignup(e) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    if (sPass !== sConf) {
      setErr('Passwords do not match.')
      setLoading(false)
      return
    }
    const passwordError = validatePassword(sPass)
    if (passwordError) {
      setErr(passwordError)
      setLoading(false)
      return
    }
    try {
      await signup(sFirstName, sLastName, sEmail, sPhone, sPass)
      showToast('Account created.', 3000)
      onClose()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setLoading(false)
    }
  }

  function handleGoogleSignIn() {
    showToast('Google sign-in is not configured yet. Please use email or phone for now.', 4500)
  }

  async function handleForgot(e) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      await api.resetRequest({ email: fEmail, name: fEmail })
      setFDone(true)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid var(--line)',
    borderRadius: 7,
    fontSize: '0.95rem',
    marginBottom: 10,
    boxSizing: 'border-box',
    background: 'var(--card-bg)',
    color: 'var(--text)'
  }

  const btnStyle = {
    width: '100%',
    padding: 11,
    borderRadius: 8,
    fontSize: '1rem',
  }

  const linkStyle = { background: 'none', border: 'none', color: 'var(--accent-dark)', cursor: 'pointer', fontWeight: 600 }

  return (
    <Modal show={show} onClose={onClose} maxWidth={460}>
      {tab === 'login' && (
        <>
          <h3 style={{ color: 'var(--primary)', marginBottom: 8 }}>Login</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 12 }}>
            Sign in with your email, phone number, or Google.
          </p>
          <form onSubmit={handleLogin}>
            <input style={inputStyle} placeholder="Email or Phone Number" value={loginInput} onChange={(e) => setLoginInput(e.target.value)} required />
            <input style={inputStyle} type="password" placeholder="Password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} required />
            {err && <p style={{ color: 'var(--danger)', fontSize: '0.88rem', marginBottom: 8 }}>{err}</p>}
            <button className="btn-primary-ui" style={btnStyle} disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
          </form>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            style={{
              ...btnStyle,
              marginTop: 10,
              background: 'rgb(255,255,255)',
              color: 'var(--text)',
              border: '1px solid rgb(203,213,225)'
            }}
          >
            Continue with Google
          </button>
          <p style={{ textAlign: 'center', marginTop: 10, fontSize: '0.88rem' }}>
            <button onClick={() => { setTab('forgot'); setErr('') }} style={{ ...linkStyle, fontWeight: 500 }}>Forgot password?</button>
          </p>
          <p style={{ textAlign: 'center', marginTop: 6, fontSize: '0.88rem' }}>
            No account? <button onClick={() => { setTab('signup'); setErr('') }} style={linkStyle}>Sign up here</button>
          </p>
        </>
      )}

      {tab === 'signup' && (
        <>
          <h3 style={{ color: 'var(--primary)', marginBottom: 16 }}>Create Account</h3>
          <form onSubmit={handleSignup}>
            <input style={inputStyle} placeholder="First Name" value={sFirstName} onChange={(e) => setSFirstName(e.target.value)} required />
            <input style={inputStyle} placeholder="Last Name" value={sLastName} onChange={(e) => setSLastName(e.target.value)} required />
            <input style={inputStyle} type="email" placeholder="Email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} required />
            <input style={inputStyle} type="tel" placeholder="Phone e.g. 0712345678" value={sPhone} onChange={(e) => setSPhone(e.target.value)} required />
            <input style={inputStyle} type="password" placeholder="Password" value={sPass} onChange={(e) => setSPass(e.target.value)} required />
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: -6, marginBottom: 6 }}>
              Password must be at least 8 characters and include uppercase, lowercase, number, and special character.
            </p>
            <input style={inputStyle} type="password" placeholder="Confirm Password" value={sConf} onChange={(e) => setSConf(e.target.value)} required />
            {err && <p style={{ color: 'var(--danger)', fontSize: '0.88rem', marginBottom: 8 }}>{err}</p>}
            <button className="btn-primary-ui" style={btnStyle} disabled={loading}>{loading ? 'Creating...' : 'Create Account'}</button>
          </form>
          <p style={{ textAlign: 'center', marginTop: 10, fontSize: '0.88rem' }}>
            Already have an account? <button onClick={() => { setTab('login'); setErr('') }} style={linkStyle}>Login here</button>
          </p>
        </>
      )}

      {tab === 'forgot' && (
        <>
          <h3 style={{ color: 'var(--primary)', marginBottom: 16 }}>Forgot Password</h3>
          {fDone ? (
            <>
              <p style={{ color: 'var(--success)', marginBottom: 16 }}>Reset request sent. The admin will set a new password for you.</p>
              <button className="btn-primary-ui" style={btnStyle} onClick={() => { setTab('login'); setFDone(false) }}>Back to Login</button>
            </>
          ) : (
            <form onSubmit={handleForgot}>
              <input style={inputStyle} type="email" placeholder="Your email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} required />
              {err && <p style={{ color: 'var(--danger)', fontSize: '0.88rem', marginBottom: 8 }}>{err}</p>}
              <button className="btn-primary-ui" style={btnStyle} disabled={loading}>{loading ? 'Sending...' : 'Request Password Reset'}</button>
              <p style={{ textAlign: 'center', marginTop: 10 }}>
                <button onClick={() => { setTab('login'); setErr('') }} style={{ ...linkStyle, fontSize: '0.88rem' }}>Back to Login</button>
              </p>
            </form>
          )}
        </>
      )}
    </Modal>
  )
}

function validatePassword(password) {
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.'
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.'
  if (!/\d/.test(password)) return 'Password must include at least one number.'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one special character.'
  return ''
}
