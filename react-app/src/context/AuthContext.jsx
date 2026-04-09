import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(() => JSON.parse(localStorage.getItem('g69user') || 'null'));
  const [wishlist, setWL]   = useState(() => JSON.parse(localStorage.getItem('g69wishlist') || '[]'));

  useEffect(() => { localStorage.setItem('g69user', JSON.stringify(user)); }, [user]);
  useEffect(() => { localStorage.setItem('g69wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  async function login(input, password) {
    const data = await api.login({ input, password });
    const u = data.user || { name: input, email: input, phone: '' };
    setUser(u);
    api.trackActivity({ name: u.name, email: u.email, action: 'login' }).catch(() => {});
    return u;
  }

  async function signup(firstName, lastName, email, phone, password) {
    const fullName = `${String(firstName || '').trim()} ${String(lastName || '').trim()}`.trim();
    const data = await api.signup({ firstName, lastName, name: fullName, email, phone, password });
    const u = data.user || { name: fullName, email, phone };
    setUser(u);
    api.trackActivity({ name: fullName, email, action: 'signup' }).catch(() => {});
    return u;
  }

  function logout() {
    if (user) api.trackActivity({ name: user.name, email: user.email, action: 'logout' }).catch(() => {});
    setUser(null);
    localStorage.removeItem('g69user');
  }

  function toggleWishlist(product) {
    setWL(prev => {
      const idx = prev.findIndex(w => w.name === product.name);
      return idx === -1
        ? [...prev, { name: product.name, price: product.price, originalPrice: product.originalPrice, image: (product.images?.[0]) || product.image }]
        : prev.filter((_, i) => i !== idx);
    });
  }

  function inWishlist(name) { return wishlist.some(w => w.name === name); }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, wishlist, toggleWishlist, inWishlist }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
