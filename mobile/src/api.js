import { API_URL } from './config';

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(`Can't reach the server at ${API_URL}. Check your internet and API_URL in src/config.js.`, 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong', res.status, data);
  return data;
}

export const rupees = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const discountPct = (p) => (p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0);

export const formatAddress = (a) => (a ? [a.house, a.area, a.landmark].filter(Boolean).join(', ') : '');

export const STATUS = {
  payment_pending: { title: 'Waiting for payment', icon: 'card-outline', color: '#C77700' },
  placed: { title: 'Order confirmed', icon: 'checkmark-circle', color: '#0E6E6A' },
  packed: { title: 'Order packed', icon: 'cube', color: '#0E6E6A' },
  out_for_delivery: { title: 'On the way', icon: 'bicycle', color: '#0E6E6A' },
  delivered: { title: 'Delivered', icon: 'checkmark-done-circle', color: '#0E6E6A' },
  cancelled: { title: 'Cancelled', icon: 'close-circle', color: '#D7263D' },
};
