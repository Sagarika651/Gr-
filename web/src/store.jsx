import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

// Keep in sync with backend/src/seed.js settings (the server always recalculates the final bill).
const FREE_DELIVERY_ABOVE = 199;
const DELIVERY_FEE = 30;
const HANDLING_FEE = 4;
const SMALL_CART_FEE = 20;
const SMALL_CART_BELOW = 99;

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  // cart: { [productId]: { product, qty } }
  const [cart, setCart] = useState(() => readJSON('fc_cart', {}));
  const [token, setToken] = useState(() => localStorage.getItem('fc_token'));
  const [user, setUser] = useState(() => readJSON('fc_user', null));
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => localStorage.setItem('fc_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => {
    if (token) localStorage.setItem('fc_token', token);
    else localStorage.removeItem('fc_token');
    localStorage.setItem('fc_user', JSON.stringify(user));
  }, [token, user]);

  // Verify a stored session is still valid.
  useEffect(() => {
    if (token) api('/auth/me', { token }).then(setUser).catch(() => logout());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function add(product) {
    setCart((c) => {
      const qty = (c[product.id]?.qty || 0) + 1;
      if (qty > product.stock) return c;
      return { ...c, [product.id]: { product, qty } };
    });
  }

  function remove(productId) {
    setCart((c) => {
      const line = c[productId];
      if (!line) return c;
      const next = { ...c };
      if (line.qty <= 1) delete next[productId];
      else next[productId] = { ...line, qty: line.qty - 1 };
      return next;
    });
  }

  const clearCart = () => setCart({});

  async function login(email, password) {
    const res = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(res.token);
    setUser(res.user);
  }

  async function register(name, email, password) {
    const res = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    setToken(res.token);
    setUser(res.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  const totals = useMemo(() => {
    const lines = Object.values(cart);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
    const savings = lines.reduce((s, l) => s + l.qty * (l.product.mrp - l.product.price), 0);
    const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
    const handlingFee = subtotal > 0 ? HANDLING_FEE : 0;
    const smallCartFee = subtotal > 0 && subtotal < SMALL_CART_BELOW ? SMALL_CART_FEE : 0;
    return { count, subtotal, savings, deliveryFee, handlingFee, smallCartFee, total: subtotal + deliveryFee + handlingFee + smallCartFee, freeAbove: FREE_DELIVERY_ABOVE };
  }, [cart]);

  const value = {
    cart, add, remove, clearCart, totals,
    token, user, login, register, logout,
    cartOpen, setCartOpen,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
