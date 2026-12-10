import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { failure } from './routes.js';

const assets = new Map(await Promise.all(Object.entries({ '/': ['index.html','text/html'], '/ui.js': ['ui.js','text/javascript'], '/ui.css': ['ui.css','text/css'] }).map(async ([path,[name,type]]) => [path,{ type, body: await readFile(new URL(`./public/${name}`, import.meta.url)) }])));
const digest = s => createHash('sha256').update(s).digest();
const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };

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
  return async function handle(req, res) {
    res.setHeader('cache-control','no-store');
    res.setHeader('content-security-policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if (!timingSafeEqual(expected, digest(req.headers.authorization || ''))) {
      res.setHeader('www-authenticate','Basic realm="Simple Proxy"');
      return json(res,401,{ message:'Authentication required.' });
    }
    try {
      if (req.url === '/ca.crt' && req.method === 'GET' && publicCA) {
        res.writeHead(200,{'content-type':'application/x-pem-file','content-disposition':'attachment; filename="ca.crt"'});
        return res.end(publicCA);
      }
      if (req.url === '/ca.key' && req.method === 'GET' && caKey) {
        res.writeHead(200,{'content-type':'application/x-pem-file','content-disposition':'attachment; filename="ca.key"'});
        return res.end(caKey);
      }
      const asset = assets.get(req.url);
      if (req.method === 'GET' && asset) { res.writeHead(200, { 'content-type': asset.type+'; charset=utf-8' }); return res.end(asset.body); }
      const member = /^\/api\/proxies\/([a-z0-9-]+)$/.exec(req.url);
      if (!member && req.url !== '/api/proxies') throw failure(404,'Not found.');
      if (!member && req.method === 'GET') return json(res,200,{ domain, routes: routes.list(), hasLocalCA:Boolean(publicCA) });
      if (!(member ? ['PUT','DELETE'] : ['POST']).includes(req.method)) throw failure(405,'Method not allowed.');
      if (req.headers.origin !== `https://admin.${domain}`) throw failure(403,'Invalid origin.');
      if (req.method === 'DELETE') { await routes.remove(member[1]); res.writeHead(204); return res.end(); }
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw failure(415,'Expected JSON.');
      if (member) return json(res,200,await routes.edit(member[1],await body(req)));
      json(res,201,await routes.add(await body(req)));
    } catch (e) { json(res,e.status || 500,{ message:e.status ? e.message : 'Could not save this proxy.', field:e.field }); }
  };
}
