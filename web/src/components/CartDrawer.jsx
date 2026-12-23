import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { rupees } from '../api';
import { QtyControl } from './ProductCard.jsx';

export default function CartDrawer() {
  const { cart, totals, cartOpen, setCartOpen } = useStore();
  const navigate = useNavigate();
  const lines = Object.values(cart);

  if (!cartOpen) return null;
  return (
    <div className="overlay" onClick={() => setCartOpen(false)}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>My Cart</h2>
          <button className="link-btn" onClick={() => setCartOpen(false)}>✕</button>
        </div>

        {lines.length === 0 ? (
          <div className="empty">
            <div style={{ fontSize: 56 }}>🧺</div>
            <p>Your cart is empty</p>
            <button className="btn" onClick={() => setCartOpen(false)}>Start shopping</button>
          </div>
        ) : (
          <>
            {totals.subtotal < totals.freeAbove && (
              <div className="notice">Add {rupees(totals.freeAbove - totals.subtotal)} more for FREE delivery</div>
            )}
            <div className="drawer-lines">
              {lines.map(({ product, qty }) => (
                <div className="line" key={product.id}>
                  <div className="line-img">{product.image}</div>
                  <div className="line-info">
                    <div>{product.name}</div>
                    <small>{product.unit}</small>
                    <div className="price">{rupees(product.price * qty)}</div>
                  </div>
                  <QtyControl product={product} />
                </div>
              ))}
            </div>
            <div className="bill">
              <Row label="Items total" value={rupees(totals.subtotal)} />
              <Row label="Delivery fee" value={totals.deliveryFee ? rupees(totals.deliveryFee) : 'FREE'} />
              <Row label="Handling charge" value={rupees(totals.handlingFee)} />
              {totals.smallCartFee > 0 && <Row label="Small cart charge" value={rupees(totals.smallCartFee)} />}
              {totals.savings > 0 && <Row label="You save" value={rupees(totals.savings)} green />}
              <Row label={<b>To pay</b>} value={<b>{rupees(totals.total)}</b>} />
            </div>
            <button
              className="btn btn-block"
              onClick={() => { setCartOpen(false); navigate('/checkout'); }}
            >
              Proceed to checkout
            </button>
          </>
        )}
      </aside>
    </div>
  );
}

export function Row({ label, value, green }) {
  return (
    <div className={'row' + (green ? ' green' : '')}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
