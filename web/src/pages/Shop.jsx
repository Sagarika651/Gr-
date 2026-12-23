import { useEffect, useState } from 'react';
import { api } from '../api';
import ProductCard from '../components/ProductCard.jsx';

export default function Shop() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/categories').then(setCategories).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (query) params.set('q', query);
    setLoading(true);
    const t = setTimeout(() => {
      api('/products?' + params)
        .then((p) => { setProducts(p); setError(''); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250); // debounce search typing
    return () => clearTimeout(t);
  }, [category, query]);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Groceries delivered in 20 minutes</h1>
          <p>Fresh fruits, vegetables, dairy and daily essentials at the best prices.</p>
        </div>
        <input
          className="search"
          placeholder="Search for milk, atta, apples…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </section>

      <div className="chips">
        <button className={'chip' + (category === '' ? ' active' : '')} onClick={() => setCategory('')}>🛒 All</button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={'chip' + (category === c.id ? ' active' : '')}
            onClick={() => setCategory(c.id)}
          >
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      {error && <div className="error">Couldn't reach the store server: {error}. Is the backend running?</div>}
      {loading && products.length === 0 ? (
        <p className="muted">Loading products…</p>
      ) : products.length === 0 ? (
        <p className="muted">No products found.</p>
      ) : (
        <div className="grid">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </>
  );
}
