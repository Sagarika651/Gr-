import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { api, rupees } from '../api';
import { STATUS_LABEL } from './Orders.jsx';

const EMPTY = { name: '', category: 'fruits-veg', subcategory: '', price: '', mrp: '', unit: '', image: '🛒', imageUrl: '', stock: '', bestseller: false };
const PAYMENT_LABEL = { paid: '✅ Paid', pending: '⏳ Pending', cod_pending: '💵 COD', failed: '❌ Failed', refund_pending: '↩️ Refund due' };
const formatAddress = (a) => (typeof a === 'string' ? a : [a?.house, a?.area, a?.landmark].filter(Boolean).join(', '));

export default function Admin() {
  const { token } = useStore();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [riders, setRiders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [rider, setRider] = useState({ name: '', phone: '' });
  const [error, setError] = useState('');

  const loadAll = () => {
    api('/admin/orders', { token }).then(setOrders).catch((e) => setError(e.message));
    api('/admin/riders', { token }).then(setRiders).catch(() => {});
    api('/admin/coupons', { token }).then(setCoupons).catch(() => {});
    api('/products').then(setProducts);
    api('/categories').then(setCategories);
  };
  useEffect(() => {
    loadAll();
    const t = setInterval(() => api('/admin/orders', { token }).then(setOrders).catch(() => {}), 10000); // live order feed
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn) => {
    setError('');
    try { await fn(); loadAll(); } catch (e) { setError(e.message); }
  };

  const updateOrder = (id, body) => run(() => api(`/admin/orders/${id}`, { method: 'PATCH', token, body }));

  const saveProduct = (e) => {
    e.preventDefault();
    run(async () => {
      if (editingId) await api(`/products/${editingId}`, { method: 'PUT', token, body: form });
      else await api('/products', { method: 'POST', token, body: form });
      setForm(EMPTY);
      setEditingId(null);
    });
  };

  const del = (id) => window.confirm('Delete this product?') && run(() => api(`/products/${id}`, { method: 'DELETE', token }));

  const addRider = (e) => {
    e.preventDefault();
    run(async () => {
      await api('/admin/riders', { method: 'POST', token, body: rider });
      setRider({ name: '', phone: '' });
    });
  };

  const toggleCoupon = (c) => run(() => api(`/admin/coupons/${c.code}`, { method: 'PUT', token, body: { active: !c.active } }));

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const live = orders.filter((o) => ['placed', 'packed', 'out_for_delivery'].includes(o.status));
  const revenue = orders.filter((o) => !['cancelled', 'payment_pending'].includes(o.status)).reduce((s, o) => s + o.total, 0);
  const subcats = categories.find((c) => c.id === form.category)?.subcategories || [];

  return (
    <>
      <h2>Admin dashboard</h2>
      <div className="stats">
        <div className="panel stat"><small>Live orders</small><b>{live.length}</b></div>
        <div className="panel stat"><small>Revenue</small><b>{rupees(revenue)}</b></div>
        <div className="panel stat"><small>Riders online</small><b>{riders.filter((r) => r.online).length}/{riders.length}</b></div>
        <div className="panel stat"><small>Low stock (&lt;10)</small><b>{products.filter((p) => p.stock < 10).length}</b></div>
      </div>

      <div className="chips">
        {['orders', 'products', 'riders', 'coupons'].map((t) => (
          <button key={t} className={'chip' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      {error && <div className="error">{error}</div>}

      {tab === 'orders' && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Address</th><th>Rider</th><th>Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}<br /><small className="muted">{new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></td>
                  <td>{o.customer?.name || '—'}<br /><small className="muted">{o.phone}</small></td>
                  <td>{o.items.map((i) => `${i.name}×${i.qty}`).join(', ')}{o.instructions && <><br /><small className="muted">📝 {o.instructions}</small></>}</td>
                  <td>{rupees(o.total)}</td>
                  <td><small>{PAYMENT_LABEL[o.paymentStatus] || o.paymentStatus}</small></td>
                  <td><small>{formatAddress(o.address)}</small></td>
                  <td>
                    <select value={o.riderId || ''} onChange={(e) => updateOrder(o.id, { riderId: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">Unassigned</option>
                      {riders.map((r) => <option key={r.id} value={r.id}>{r.name}{r.online ? '' : ' (offline)'}</option>)}
                    </select>
                  </td>
                  <td>
                    <select value={o.status} onChange={(e) => updateOrder(o.id, { status: e.target.value })}>
                      {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={8} className="muted center">No orders yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <>
          <form className="panel product-form" onSubmit={saveProduct}>
            <input placeholder="Emoji" value={form.image} onChange={set('image')} style={{ maxWidth: 70 }} />
            <input required placeholder="Name" value={form.name} onChange={set('name')} />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value, subcategory: '' })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.subcategory} onChange={set('subcategory')}>
              <option value="">Sub-category…</option>
              {subcats.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required type="number" placeholder="Price" value={form.price} onChange={set('price')} />
            <input type="number" placeholder="MRP" value={form.mrp} onChange={set('mrp')} />
            <input placeholder="Unit (1 kg)" value={form.unit} onChange={set('unit')} />
            <input type="number" placeholder="Stock" value={form.stock} onChange={set('stock')} />
            <input placeholder="Photo URL (optional)" value={form.imageUrl} onChange={set('imageUrl')} />
            <label style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={!!form.bestseller} onChange={set('bestseller')} /> Bestseller
            </label>
            <button className="btn">{editingId ? 'Update' : 'Add product'}</button>
            {editingId && <button type="button" className="link-btn" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>}
          </form>
          <div className="table-wrap">
            <table>
              <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontSize: 24 }}>{p.imageUrl ? <img src={p.imageUrl} alt="" width="36" /> : p.image}</td>
                    <td>{p.name}{p.bestseller && ' ⭐'}<br /><small className="muted">{p.unit}</small></td>
                    <td>{p.category}<br /><small className="muted">{p.subcategory}</small></td>
                    <td>{rupees(p.price)}{p.mrp > p.price && <><br /><small className="muted"><s>{rupees(p.mrp)}</s></small></>}</td>
                    <td className={p.stock < 10 ? 'danger' : ''}>{p.stock}</td>
                    <td>
                      <button className="link-btn" onClick={() => { setEditingId(p.id); setForm({ ...EMPTY, ...p }); window.scrollTo(0, 0); }}>Edit</button>
                      {' · '}
                      <button className="link-btn danger" onClick={() => del(p.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'riders' && (
        <>
          <form className="panel product-form" onSubmit={addRider}>
            <input required placeholder="Rider name" value={rider.name} onChange={(e) => setRider({ ...rider, name: e.target.value })} />
            <input required placeholder="10-digit phone" value={rider.phone} onChange={(e) => setRider({ ...rider, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
            <button className="btn">Add delivery partner</button>
          </form>
          <p className="muted">Riders log in to the mobile app with their phone number and OTP. They see the rider screen automatically.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Phone</th><th>Status</th><th>Active orders</th><th>Delivered</th></tr></thead>
              <tbody>
                {riders.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.phone}</td>
                    <td>{r.online ? '🟢 Online' : '⚪ Offline'}</td>
                    <td>{orders.filter((o) => o.riderId === r.id && ['packed', 'out_for_delivery'].includes(o.status)).length}</td>
                    <td>{orders.filter((o) => o.riderId === r.id && o.status === 'delivered').length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'coupons' && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Offer</th><th>Min order</th><th>Used</th><th>Status</th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code}>
                  <td><b>{c.code}</b></td>
                  <td>{c.description}</td>
                  <td>{rupees(c.minOrder)}</td>
                  <td>{orders.filter((o) => o.bill?.coupon?.code === c.code && !o.bill.coupon.error && o.status !== 'cancelled').length}</td>
                  <td><button className="link-btn" onClick={() => toggleCoupon(c)}>{c.active ? '🟢 Active – disable' : '⚪ Off – enable'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
