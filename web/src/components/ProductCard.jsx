import { useStore } from '../store.jsx';
import { rupees } from '../api';

export function QtyControl({ product }) {
  const { cart, add, remove } = useStore();
  const qty = cart[product.id]?.qty || 0;
  if (product.stock === 0) return <button className="btn btn-disabled" disabled>Out of stock</button>;
  if (qty === 0) return <button className="btn btn-outline" onClick={() => add(product)}>ADD</button>;
  return (
    <div className="qty">
      <button onClick={() => remove(product.id)} aria-label="Remove one">−</button>
      <span>{qty}</span>
      <button onClick={() => add(product)} aria-label="Add one" disabled={qty >= product.stock}>+</button>
    </div>
  );
}

export default function ProductCard({ product }) {
  const off = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
  return (
    <div className="card">
      {off > 0 && <span className="badge">{off}% OFF</span>}
      <div className="card-img">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : product.image}</div>
      <div className="card-name">{product.name}</div>
      <div className="card-unit">{product.unit}</div>
      <div className="card-bottom">
        <div>
          <div className="price">{rupees(product.price)}</div>
          {off > 0 && <div className="mrp">{rupees(product.mrp)}</div>}
        </div>
        <QtyControl product={product} />
      </div>
    </div>
  );
}
