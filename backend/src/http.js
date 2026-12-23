// A tiny web framework built on Node's own `http` module (no packages needed).
// It supports the parts of the Express API this project uses:
//   app.get/post/put/patch/delete(path, ...handlers), app.use(errorHandler), app.listen()
//   req.params, req.query, req.body (JSON), req.headers
//   res.status(), res.json(), res.send(), res.redirect(), res.end()
// CORS is enabled for every route, so the website and app can call the API.
const http = require('http');

const MAX_BODY = 1024 * 1024; // 1 MB

function compile(path) {
  const keys = [];
  const pattern = path.replace(/\/:([A-Za-z0-9_]+)/g, (_, key) => {
    keys.push(key);
    return '/([^/]+)';
  });
  return { regex: new RegExp(`^${pattern}/?$`), keys };
}

function enhance(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data));
    return res;
  };
  res.send = (body) => {
    if (typeof body === 'object' && body !== null) return res.json(body);
    if (!res.headersSent && !res.getHeader('Content-Type')) res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(String(body));
    return res;
  };
  res.redirect = (url) => {
    res.statusCode = 302;
    res.setHeader('Location', url);
    res.end();
    return res;
  };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return resolve({});
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      const type = req.headers['content-type'] || '';
      if (!type.includes('application/json')) return resolve({});
      try { resolve(JSON.parse(text)); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function createApp() {
  const routes = [];
  let errorHandler = (err, req, res) => res.status(err.status || 500).json({ error: err.message || 'Something went wrong' });

  const app = {};
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    app[method] = (path, ...handlers) => {
      routes.push({ method: method.toUpperCase(), ...compile(path), handlers: handlers.flat() });
      return app;
    };
  }
  // Only error handlers (4 arguments) are used with app.use in this project.
  app.use = (fn) => { if (fn.length === 4) errorHandler = fn; return app; };

  async function handle(req, res) {
    enhance(res);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

    const url = new URL(req.url, 'http://localhost');
    req.path = decodeURIComponent(url.pathname);
    req.query = Object.fromEntries(url.searchParams);

    const route = routes.find((r) => r.method === req.method && r.regex.test(req.path));
    if (!route) return res.status(404).json({ error: 'Not found' });
    const match = req.path.match(route.regex);
    req.params = Object.fromEntries(route.keys.map((k, i) => [k, match[i + 1]]));

    const fail = (err) => {
      if (res.writableEnded) return;
      try { errorHandler(err, req, res, () => {}); } catch (e) { res.statusCode = 500; res.end(); }
    };

    try {
      req.body = await readJson(req);
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message });
    }

    // Run the handlers in order; each calls next() to continue, or next(err) on error.
    let i = 0;
    const next = (err) => {
      if (err) return fail(err);
      const fn = route.handlers[i++];
      if (!fn) return;
      try {
        const out = fn(req, res, next);
        if (out && typeof out.catch === 'function') out.catch(fail);
      } catch (e) {
        fail(e);
      }
    };
    next();
  }

  app.listen = (port, host, cb) => http.createServer((req, res) => { handle(req, res).catch(() => { res.statusCode = 500; res.end(); }); }).listen(port, host, cb);
  return app;
}

module.exports = { createApp };
