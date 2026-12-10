import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { failure } from './routes.js';

const assets = new Map(await Promise.all(Object.entries({ '/': ['index.html','text/html'], '/ui.js': ['ui.js','text/javascript'], '/ui.css': ['ui.css','text/css'] }).map(async ([path,[name,type]]) => [path,{ type, body: await readFile(new URL(`./public/${name}`, import.meta.url)) }])));
const digest = s => createHash('sha256').update(s).digest();
const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const token = header => /(?:^|;\s*)session=([A-Za-z0-9_-]+)/.exec(header || '')?.[1];

async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    if ((size += chunk.length) > 4096) throw failure(413, 'Request too large.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()); } catch { throw failure(400, 'Expected JSON.'); }
}

export function dashboard(domain, password, routes, publicCA, caKey) {
  const expected = digest('Basic ' + Buffer.from(`admin:${password}`).toString('base64'));
  const origin = `https://admin.${domain}`;
  const sessions = new Set();
  const cookie = value => `session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/`;
  const authenticated = req => {
    const value = token(req.headers.cookie);
    return Boolean(value) && sessions.has(value);
  };
  return async function handle(req, res) {
    res.setHeader('cache-control','no-store');
    res.setHeader('content-security-policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const asset = assets.get(req.url);
      if (req.method === 'GET' && asset) { res.writeHead(200, { 'content-type': asset.type+'; charset=utf-8' }); return res.end(asset.body); }
      if (req.url === '/api/login' && req.method === 'POST') {
        if (req.headers.origin !== origin) throw failure(403,'Invalid origin.');
        const input = await body(req);
        const candidate = digest('Basic ' + Buffer.from(`admin:${String(input.password ?? '')}`).toString('base64'));
        if (!timingSafeEqual(expected, candidate)) return json(res,401,{ field:'password', message:'Incorrect password.' });
        const value = randomBytes(32).toString('base64url');
        sessions.add(value);
        res.setHeader('set-cookie', cookie(value));
        return json(res,200,{ ok:true });
      }
      if (req.url === '/api/logout' && req.method === 'POST') {
        if (req.headers.origin !== origin) throw failure(403,'Invalid origin.');
        const value = token(req.headers.cookie);
        if (value) sessions.delete(value);
        res.setHeader('set-cookie', 'session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
        return json(res,200,{ ok:true });
      }
      if (!authenticated(req)) return json(res,401,{ message:'Authentication required.' });
      if (req.url === '/ca.crt' && req.method === 'GET' && publicCA) {
        res.writeHead(200,{'content-type':'application/x-pem-file','content-disposition':'attachment; filename="ca.crt"'});
        return res.end(publicCA);
      }
      if (req.url === '/ca.key' && req.method === 'GET' && caKey) {
        res.writeHead(200,{'content-type':'application/x-pem-file','content-disposition':'attachment; filename="ca.key"'});
        return res.end(caKey);
      }
      const member = /^\/api\/proxies\/([a-z0-9-]+)$/.exec(req.url);
      if (!member && req.url !== '/api/proxies') throw failure(404,'Not found.');
      if (!member && req.method === 'GET') return json(res,200,{ domain, routes: routes.list(), hasLocalCA:Boolean(publicCA) });
      if (!(member ? ['PUT','DELETE'] : ['POST']).includes(req.method)) throw failure(405,'Method not allowed.');
      if (req.headers.origin !== origin) throw failure(403,'Invalid origin.');
      if (req.method === 'DELETE') { await routes.remove(member[1]); res.writeHead(204); return res.end(); }
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw failure(415,'Expected JSON.');
      if (member) return json(res,200,await routes.edit(member[1],await body(req)));
      json(res,201,await routes.add(await body(req)));
    } catch (e) { json(res,e.status || 500,{ message:e.status ? e.message : 'Could not save this proxy.', field:e.field }); }
  };
}
