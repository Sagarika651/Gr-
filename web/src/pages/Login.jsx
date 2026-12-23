import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';

export default function Login() {
  const { login, register } = useStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
      {mode === 'register' && (
        <>
          <label>Name</label>
          <input required value={form.name} onChange={set('name')} />
        </>
      )}
      <label>Email</label>
      <input required type="email" value={form.email} onChange={set('email')} />
      <label>Password</label>
      <input required type="password" minLength={6} value={form.password} onChange={set('password')} />
      {error && <div className="error">{error}</div>}
      <button className="btn btn-block" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Sign up'}</button>
      <p className="muted center">
        {mode === 'login' ? "New to FreshCart? " : 'Already have an account? '}
        <button type="button" className="link-btn" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Create an account' : 'Login'}
        </button>
      </p>
    </form>
  );
}
