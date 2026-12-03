function stripFrameAncestors(value) {
  if (typeof value !== 'string') return value;
  const directives = value.split(';').map(directive => directive.trim()).filter(Boolean);
  const kept = directives.filter(directive => directive.split(/\s+/, 1)[0].toLowerCase() !== 'frame-ancestors');
  if (kept.length === directives.length) return value;
  return kept.length ? kept.join('; ') : null;
}

function rewritePolicy(value) {
  if (Array.isArray(value)) {
    const values = value.map(stripFrameAncestors).filter(entry => entry !== null);
    return values.length ? values : null;
  }
  return stripFrameAncestors(value);
}

// httpxy copies upstream headers after the request handler sets its own.
// Track enabled responses so only the selected route's response is rewritten.
export function stripEmbedFrames(proxy) {
  const managed = new WeakSet();
  proxy.on('proxyRes', (upstream, req, res) => {
    if (!managed.has(res)) return;
    for (const key of Object.keys(upstream.headers)) {
      const name = key.toLowerCase();
      if (name === 'x-frame-options') delete upstream.headers[key];
      if (name === 'content-security-policy') {
        const policy = rewritePolicy(upstream.headers[key]);
        if (policy === null) delete upstream.headers[key];
        else upstream.headers[key] = policy;
      }
    }
  });

  return function handle(res) {
    managed.add(res);
  };
}
