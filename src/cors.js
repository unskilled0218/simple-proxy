const methods = ['GET', 'POST'];
const headers = ['x-api-key', 'content-type'];

// httpxy copies upstream headers after the request handler sets its own.
// Track enabled responses so an upstream cannot replace the selected policy.
export function hostCors(proxy) {
  const managed = new WeakSet();
  proxy.on('proxyRes', (upstream, req, res) => {
    if (!managed.has(res)) return;
    for (const key of Object.keys(upstream.headers)) {
      if (key.startsWith('access-control-')) delete upstream.headers[key];
    }
    const vary = String(upstream.headers.vary || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!vary.some(s => s === '*' || s.toLowerCase() === 'origin')) vary.push('Origin');
    upstream.headers.vary = vary.join(', ');
  });

  return function handle(req, res, allowedOrigin) {
    if (!allowedOrigin) return false;
    managed.add(res);
    res.setHeader('Vary', 'Origin');
    const allowed = req.headers.origin === allowedOrigin;
    const requestedMethod = req.headers['access-control-request-method'];
    if (req.method === 'OPTIONS' && req.headers.origin && requestedMethod !== undefined) {
      res.setHeader('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
      const requested = req.headers['access-control-request-headers'];
      const validHeaders = requested === undefined || requested.split(',').every(s => headers.includes(s.trim().toLowerCase()));
      if (!allowed || !methods.includes(requestedMethod) || !validHeaders) {
        res.writeHead(403);
      } else {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': allowedOrigin,
          'Access-Control-Allow-Methods': methods.join(', '),
          'Access-Control-Allow-Headers': headers.join(', ')
        });
      }
      res.end();
      return true;
    }
    if (allowed && methods.includes(req.method)) res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    return false;
  };
}
