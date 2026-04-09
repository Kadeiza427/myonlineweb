import { useState, useEffect } from 'react'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Cart from './pages/Cart'
import Profile from './pages/Profile'
import Admin from './pages/Admin'

// Simple client-side router without react-router-dom dependency
function useRoute() {
  const [path, setPath] = useState(window.location.pathname + window.location.search)
  useEffect(() => {
    const handler = () => setPath(window.location.pathname + window.location.search)
    window.addEventListener('popstate', handler)
    return () => window.removeEventListener('popstate', handler)
  }, [])
  return path
}

export function navigate(to) {
  window.history.pushState({}, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function Router() {
  const path = useRoute()
  const pathname = path.split('?')[0]

  if (pathname === '/cart')    return <Cart />
  if (pathname === '/profile') return <Profile />
  if (pathname === '/admin')   return <Admin />
  return <Home />
}

export default function App() {
  const [notifBadge,  setNotifBadge]  = useState(false)
  const [ordersBadge, setOrdersBadge] = useState(false)

  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <AppShell
            notifBadge={notifBadge}
            ordersBadge={ordersBadge}
            setNotifBadge={setNotifBadge}
            setOrdersBadge={setOrdersBadge}
          />
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

function AppShell({ notifBadge, ordersBadge, setNotifBadge, setOrdersBadge }) {
  const isAdmin = useRoute().split('?')[0] === '/admin'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {!isAdmin && (
        <Navbar
          onOpenNotif={() => { setNotifBadge(false) }}
          notifBadge={notifBadge}
          ordersBadge={ordersBadge}
          onOrdersBadgeClear={() => setOrdersBadge(false)}
        />
      )}
      <main style={{ flex: 1 }}>
        <Router />
      </main>
    </div>
  )
}
