import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { api, rupees } from '../api';
import { Row } from '../components/CartDrawer.jsx';

export default function Checkout() {
  const { cart, totals, token, clearCart } = useStore();
  const navigate = useNavigate();
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);

  const lines = Object.values(cart);

  async function placeOrder(e) {
    e.preventDefault();
    if (!/^\d{10}$/.test(phone)) return setError('Enter a valid 10-digit phone number');
    setError('');
    setPlacing(true);
    try {
      const order = await api('/orders', {
        method: 'POST',
        token,
        body: {
          items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          address,
          phone,
          paymentMethod,
        },
      });
      clearCart();
      setPlaced(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  }

  if (placed) {
    return (
      <div className="panel center">
        <div style={{ fontSize: 64 }}>✅</div>
        <h2>Order #{placed.id} placed!</h2>
        <p className="muted">We'll deliver {placed.items.length} item(s) to you soon. Total paid on delivery: {rupees(placed.total)}</p>
        <button className="btn" onClick={() => navigate('/orders')}>Track my order</button>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="panel center">
        <p>Your cart is empty.</p>
        <button className="btn" onClick={() => navigate('/')}>Go shopping</button>
      </div>
    );
  }

  return (
    <div className="checkout">
      <form className="panel" onSubmit={placeOrder}>
        <h2>Delivery details</h2>
        <label>Full address</label>
        <textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House no, street, area, city, PIN" />
        <label>Phone number</label>
        <input required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile" />
        <label>Payment</label>
        <div className="radio-group">
          <label><input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} /> Cash on delivery</label>
          <label><input type="radio" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} /> UPI on delivery</label>
        </div>
        {error && <div className="error">{error}</div>}
        <button className="btn btn-block" disabled={placing}>{placing ? 'Placing order…' : `Place order · ${rupees(totals.total)}`}</button>
      </form>

      <div className="panel">
        <h2>Order summary</h2>
        {lines.map(({ product, qty }) => (
          <Row key={product.id} label={`${product.image} ${product.name} × ${qty}`} value={rupees(product.price * qty)} />
        ))}
        <hr />
        <Row label="Items total" value={rupees(totals.subtotal)} />
        <Row label="Delivery fee" value={totals.deliveryFee ? rupees(totals.deliveryFee) : 'FREE'} />
        <Row label="Handling charge" value={rupees(totals.handlingFee)} />
        {totals.smallCartFee > 0 && <Row label="Small cart charge" value={rupees(totals.smallCartFee)} />}
        {totals.savings > 0 && <Row label="You save" value={rupees(totals.savings)} green />}
        <Row label={<b>To pay</b>} value={<b>{rupees(totals.total)}</b>} />
      </div>
    </div>
  );
}
