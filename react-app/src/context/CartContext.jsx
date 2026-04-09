import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  function addToCart(product) {
    setCart(prev => {
      const ex = prev.find(c => c.name === product.name);
      if (ex) return prev.map(c => c.name === product.name ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { ...product, qty: 1 }];
    });
  }

  function changeQty(name, delta) {
    setCart(prev => {
      const updated = prev.map(c => c.name === name ? { ...c, qty: c.qty + delta } : c);
      return updated.filter(c => c.qty > 0);
    });
  }

  function removeFromCart(name) { setCart(prev => prev.filter(c => c.name !== name)); }

  function clearCart() { setCart([]); }

  const total    = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const itemCount= cart.reduce((a, c) => a + c.qty, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, changeQty, removeFromCart, clearCart, total, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
