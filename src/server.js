import https from 'node:https';
import { certificates } from './certificates.js';
import { isIP } from 'node:net';
import { createProxyServer } from 'httpxy';
import { openRoutes, label } from './routes.js';
import { dashboard } from './admin.js';
import { hostCors } from './cors.js';
import { stripEmbedFrames } from './embed.js';

export async function createApp(env) {
  const domain = env.BASE_DOMAIN?.toLowerCase();
  if (!domain || domain.length > 189 || !domain.split('.').every(s => label.test(s))) throw Error('Set BASE_DOMAIN to a DNS suffix');
  if (!env.ADMIN_PASSWORD) throw Error('Set ADMIN_PASSWORD');
  const routes = await openRoutes(env.DATA_DIR || '/data', env.ALLOWED_NETWORKS || '');
  const {tls,refresh,publicCA,caKey} = await certificates(env,domain);
  const admin = dashboard(domain, env.ADMIN_PASSWORD, routes, publicCA, caKey);
  const proxy = createProxyServer({ changeOrigin: false, headers: { 'x-forwarded-proto': 'https' }, proxyTimeout: 30000, upgradeTimeout: 10000 });
  const handleCors = hostCors(proxy);
  const markEmbed = stripEmbedFrames(proxy);
  function host(req) { return (req.headers.host || '').toLowerCase().replace(/:443$/, ''); }
  function target(req) {
    const hostname = host(req);
    if (!hostname.endsWith('.' + domain)) return;
    const r = routes.get(hostname.slice(0, -domain.length - 1));
    if (!r) return;
    const path = req.url.split('?', 1)[0];
    let best;
    for (const location of r.locations || []) {
      const prefix = location.path;
      if (best && best.path.length >= prefix.length) continue;
      if (prefix === '/' || path === prefix || path.startsWith(prefix + '/')) best = location;
    }
    const { ip, port } = best || r;
    return { url: `http://${isIP(ip) === 6 ? '['+ip+']' : ip}:${port}`, corsOrigin: r.corsOrigin, embed: r.embed };
  }
  const server = https.createServer(tls, async (req,res) => {
    if (host(req) === `admin.${domain}`) return admin(req,res);
    const upstream = target(req);
    if (!upstream) { res.writeHead(404); return res.end('Unknown proxy'); }
    if (handleCors(req,res,upstream.corsOrigin)) return;
    if (upstream.embed) markEmbed(res);
    try { await proxy.web(req,res,{ target:upstream.url }); }
    catch { if (res.headersSent) return res.destroy(); res.writeHead(502); res.end('Upstream unavailable'); }
  });
  server.on('upgrade',(req,socket,head) => {
    const upstream = target(req);
    if (!upstream) return socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    proxy.ws(req,socket,{ target:upstream.url },head).catch(() => { if (!socket.bytesWritten) socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n'); });
  });
  if (refresh) {
    const timer = setInterval(async () => {
      try { server.setSecureContext(await refresh()); }
      catch (error) { console.error('TLS renewal check failed:',error.message); }
    },86400000).unref();
    server.once('close',()=>clearInterval(timer));
  }
  return server;
}
if (import.meta.main) (await createApp(process.env)).listen(Number(process.env.PORT || 8443));
