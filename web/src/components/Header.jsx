import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { rupees } from '../api';

export default function Header() {
  const { user, logout, totals, setCartOpen } = useStore();
  const navigate = useNavigate();

  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="logo">🛒 Fresh<span>Cart</span></Link>
        <nav className="nav">
          {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
          {user ? (
            <>
              <Link to="/orders">My Orders</Link>
              <button className="link-btn" onClick={() => { logout(); navigate('/'); }}>Logout</button>
            </>
          ) : (
            <Link to="/login">Login</Link>
          )}
          <button className="cart-btn" onClick={() => setCartOpen(true)}>
            🛍️ {totals.count > 0 ? `${totals.count} · ${rupees(totals.subtotal)}` : 'Cart'}
          </button>
        </nav>
      </div>
    </header>
  );
}
