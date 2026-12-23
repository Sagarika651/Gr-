const crypto = require('crypto');
const { data } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET is not set. Set it to a long random string before going live.');
}

const publicUser = ({ passwordHash, ...u }) => u;
// Login tokens are standard JWTs (HS256), made with Node's built-in crypto.
const b64url = (buf) => Buffer.from(buf).toString('base64url');
const hmac = (data) => crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
const TOKEN_DAYS = 60;

function sign(u) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ id: u.id, role: u.role, iat: now, exp: now + TOKEN_DAYS * 86400 }));
  return `${head}.${body}.${hmac(`${head}.${body}`)}`;
}

function verifyToken(token) {
  const [head, body, sig] = String(token).split('.');
  if (!head || !body || !sig) throw new Error('Bad token');
  const expected = hmac(`${head}.${body}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) throw new Error('Bad signature');
  const header = JSON.parse(Buffer.from(head, 'base64url').toString());
  if (header.alg !== 'HS256') throw new Error('Bad algorithm');
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
  if (payload.exp && payload.exp < Date.now() / 1000) throw new Error('Expired');
  return payload;
}

function userFromToken(token) {
  try {
    const { id } = verifyToken(token);
    return data.users.find((u) => u.id === id) || null;
  } catch {
    return null;
  }
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const user = token && userFromToken(token);
  if (!user) return res.status(401).json({ error: 'Please log in again' });
  if (user.blocked) return res.status(403).json({ error: 'Your account is blocked' });
  req.user = user;
  next();
}

const role = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'Not allowed' });

// Distance between two coordinates in km (haversine).
function distanceKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number')) return null;
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function isServiceable(lat, lng) {
  const s = data.settings;
  if (!s.serviceRadiusKm) return true;
  const d = distanceKm(s.storeLat, s.storeLng, lat, lng);
  return d === null ? true : d <= s.serviceRadiusKm;
}

const isPhone = (p) => /^[6-9]\d{9}$/.test(String(p || ''));

module.exports = { JWT_SECRET, publicUser, sign, userFromToken, auth, role, distanceKm, isServiceable, isPhone };
