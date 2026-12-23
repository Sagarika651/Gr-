import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { api, rupees } from '../api';

export const STATUS_LABEL = {
  payment_pending: '💳 Awaiting payment',
  placed: '🟡 Placed',
  packed: '📦 Packed',
  out_for_delivery: '🛵 Out for delivery',
  delivered: '✅ Delivered',
  cancelled: '❌ Cancelled',
};

export default function Orders() {
  const { token } = useStore();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/orders', { token }).then(setOrders).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function cancel(id) {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await api(`/orders/${id}/cancel`, { method: 'POST', token });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="error">{error}</div>;
  if (!orders) return <p className="muted">Loading orders…</p>;
  if (orders.length === 0) return <div className="panel center"><p>You haven't placed any orders yet.</p></div>;

  return (
    <>
      <h2>My Orders</h2>
      {orders.map((o) => (
        <div className="panel order" key={o.id}>
          <div className="order-head">
            <div>
              <b>Order #{o.id}</b>
              <div className="muted">{new Date(o.createdAt).toLocaleString('en-IN')}</div>
            </div>
            <span className={'status ' + o.status}>{STATUS_LABEL[o.status]}</span>
          </div>
          <div className="order-items">
            {o.items.map((i) => <span key={i.productId}>{i.image} {i.name} × {i.qty}</span>)}
          </div>
          <div className="order-foot">
            <b>{rupees(o.total)}</b>
            {o.status === 'placed' && <button className="link-btn danger" onClick={() => cancel(o.id)}>Cancel order</button>}
          </div>
        </div>
      ))}
    </>
  );
}
