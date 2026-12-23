import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { api } from '../api';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const KEYS = { token: 'fc_token', user: 'fc_user', cart: 'fc_cart', address: 'fc_address', recent: 'fc_recent' };

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState({}); // { [productId]: { product, qty } }
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(null);
  const [coupon, setCoupon] = useState('');
  const [etaMinutes, setEtaMinutes] = useState(10);
  const [freeDeliveryAbove, setFreeDeliveryAbove] = useState(199);
  const [recentSearches, setRecentSearches] = useState([]);

  // ---------- restore saved state ----------
  useEffect(() => {
    (async () => {
      try {
        const vals = await AsyncStorage.multiGet(Object.values(KEYS));
        const get = (k) => vals.find(([key]) => key === k)?.[1];
        if (get(KEYS.cart)) setCart(JSON.parse(get(KEYS.cart)));
        if (get(KEYS.address)) setAddressId(Number(get(KEYS.address)));
        if (get(KEYS.recent)) setRecentSearches(JSON.parse(get(KEYS.recent)));
        const t = get(KEYS.token);
        if (t) {
          setToken(t);
          if (get(KEYS.user)) setUser(JSON.parse(get(KEYS.user)));
        }
      } catch {}
      setReady(true);
    })();
  }, []);

  // ---------- persist ----------
  useEffect(() => { if (ready) AsyncStorage.setItem(KEYS.cart, JSON.stringify(cart)); }, [cart, ready]);
  useEffect(() => { if (ready && addressId) AsyncStorage.setItem(KEYS.address, String(addressId)); }, [addressId, ready]);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEYS.recent, JSON.stringify(recentSearches)); }, [recentSearches, ready]);
  useEffect(() => {
    if (!ready) return;
    if (token) AsyncStorage.multiSet([[KEYS.token, token], [KEYS.user, JSON.stringify(user)]]);
    else AsyncStorage.multiRemove([KEYS.token, KEYS.user]);
  }, [token, user, ready]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setAddresses([]);
    setAddressId(null);
    AsyncStorage.removeItem(KEYS.address);
  }, []);

  // API call with the user's token; logs out on an expired session.
  const authed = useCallback(
    async (path, opts = {}) => {
      try {
        return await api(path, { ...opts, token });
      } catch (e) {
        if (e.status === 401) logout();
        throw e;
      }
    },
    [token, logout]
  );

  const refreshAddresses = useCallback(async () => {
    if (!token) return [];
    const list = await api('/addresses', { token });
    setAddresses(list);
    return list;
  }, [token]);

  // Refresh profile and addresses whenever we have a session.
  useEffect(() => {
    if (!ready || !token) return;
    api('/auth/me', { token }).then(setUser).catch((e) => e.status === 401 && logout());
    refreshAddresses().catch(() => {});
  }, [ready, token]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- auth ----------
  const sendOtp = (phone) => api('/auth/otp/send', { method: 'POST', body: { phone } });

  async function verifyOtp(phone, otp) {
    const res = await api('/auth/otp/verify', { method: 'POST', body: { phone, otp } });
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  async function updateProfile(fields) {
    const u = await authed('/me', { method: 'PATCH', body: fields });
    setUser(u);
    return u;
  }

  // ---------- addresses ----------
  async function saveAddress(fields, id) {
    const a = id
      ? await authed(`/addresses/${id}`, { method: 'PUT', body: fields })
      : await authed('/addresses', { method: 'POST', body: fields });
    await refreshAddresses();
    setAddressId(a.id);
    return a;
  }

  async function deleteAddress(id) {
    await authed(`/addresses/${id}`, { method: 'DELETE' });
    const list = await refreshAddresses();
    if (addressId === id) setAddressId(list[0]?.id || null);
  }

  const selectedAddress = addresses.find((a) => a.id === addressId) || addresses[0] || null;

  // ---------- cart ----------
  const add = useCallback((product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCart((c) => {
      const qty = (c[product.id]?.qty || 0) + 1;
      if (qty > product.stock) return c;
      return { ...c, [product.id]: { product, qty } };
    });
  }, []);

  const remove = useCallback((productId) => {
    setCart((c) => {
      const line = c[productId];
      if (!line) return c;
      const next = { ...c };
      if (line.qty <= 1) delete next[productId];
      else next[productId] = { ...line, qty: line.qty - 1 };
      return next;
    });
  }, []);

  const addMany = useCallback((lines) => {
    setCart((c) => {
      const next = { ...c };
      for (const { product, qty } of lines) {
        const q = Math.min(product.stock, (next[product.id]?.qty || 0) + qty);
        if (q > 0) next[product.id] = { product, qty: q };
      }
      return next;
    });
  }, []);

  // Replace stored product snapshots with fresh data (price/stock may change).
  const syncCartProducts = useCallback((products) => {
    setCart((c) => {
      const next = { ...c };
      for (const p of products) if (next[p.id]) next[p.id] = { product: p, qty: Math.min(next[p.id].qty, p.stock) };
      for (const id of Object.keys(next)) if (next[id].qty <= 0) delete next[id];
      return next;
    });
  }, []);

  const clearCart = useCallback(() => { setCart({}); setCoupon(''); }, []);

  // Add a past order's items back to the cart using current prices and stock.
  const reorder = useCallback(async (items) => {
    const products = await api('/products?ids=' + items.map((i) => i.productId).join(','));
    const lines = items
      .map((i) => ({ product: products.find((p) => p.id === i.productId), qty: i.qty }))
      .filter((l) => l.product && l.product.stock > 0);
    addMany(lines);
    return { added: lines.length, unavailable: items.length - lines.length };
  }, [addMany]);

  const cartLines = useMemo(() => Object.values(cart), [cart]);
  const cartCount = cartLines.reduce((t, l) => t + l.qty, 0);
  const cartTotal = cartLines.reduce((t, l) => t + l.qty * l.product.price, 0);

  function addRecentSearch(q) {
    const s = q.trim();
    if (!s) return;
    setRecentSearches((r) => [s, ...r.filter((x) => x.toLowerCase() !== s.toLowerCase())].slice(0, 8));
  }

  const value = {
    ready, token, user, authed, sendOtp, verifyOtp, updateProfile, logout,
    addresses, selectedAddress, setAddressId, saveAddress, deleteAddress, refreshAddresses,
    cart, cartLines, cartCount, cartTotal, add, remove, addMany, clearCart, syncCartProducts, reorder,
    coupon, setCoupon, etaMinutes, setEtaMinutes, freeDeliveryAbove, setFreeDeliveryAbove,
    recentSearches, addRecentSearch, clearRecentSearches: () => setRecentSearches([]),
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
