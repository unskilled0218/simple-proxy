import { BlockList, isIP } from 'node:net';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';

export const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export function failure(status, message, field) {
  return Object.assign(new Error(message), { status, field });
}

function allowedNetworks(cidrs) {
  const nets = new BlockList();
  for (const entry of cidrs.split(',')) {
    const match = /^([^/%]+)\/(\d+)$/.exec(entry.trim());
    if (!match || !isIP(match[1])) throw Error('Expected ALLOWED_NETWORKS as comma-separated CIDRs');
    nets.addSubnet(match[1], Number(match[2]), isIP(match[1]) === 4 ? 'ipv4' : 'ipv6');
  }
  return nets;
}

export async function openRoutes(dir, cidrs) {
  const allowed = allowedNetworks(cidrs);
  let routes = new Map();
  const file = join(dir, 'routes.json');
  function target(input, prefix = '') {
    const { ip, port } = input;
    if (typeof ip !== 'string' || ip.includes('%') || !isIP(ip) || !allowed.check(ip, isIP(ip) === 4 ? 'ipv4' : 'ipv6')) throw failure(400, 'Enter an IP in an allowed network.', prefix + 'ip');
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw failure(400, 'Enter a port from 1 to 65535.', prefix + 'port');
    return { ip, port };
  }
  function validate(input, original) {
    const name = typeof input?.name === 'string' ? input.name.toLowerCase() : '';
    if (!label.test(name) || name === 'admin') throw failure(400, 'Enter one DNS label other than admin.', 'name');
    if (name !== original && routes.has(name)) throw failure(409, 'This name is already in use.', 'name');
    const route = { name, ...target(input) };
    const origin = input.corsOrigin === undefined ? routes.get(original)?.corsOrigin : input.corsOrigin;
    if (origin !== undefined && origin !== '') {
      const url = typeof origin === 'string' ? URL.parse(origin) : null;
      if (!url || !['https:', 'http:'].includes(url.protocol) || url.origin !== origin || /[*,]/.test(origin)) {
        throw failure(400, 'Enter an exact origin such as https://ha.home.lan, without a path or trailing slash.', 'corsOrigin');
      }
      route.corsOrigin = origin;
    }
    const embed = input.embed === undefined ? routes.get(original)?.embed : input.embed;
    if (embed !== undefined) {
      const enabled = embed === true || embed === 'true';
      const disabled = embed === false || embed === null || embed === '' || embed === 'false';
      if (!enabled && !disabled) throw failure(400, 'Expected true or false.', 'embed');
      if (enabled) route.embed = true;
    }
    const locations = input.locations === undefined ? routes.get(original)?.locations : input.locations;
    if (locations === undefined) return route;
    if (!Array.isArray(locations)) throw failure(400, 'Expected a list of locations.');
    const paths = new Set();
    route.locations = locations.map((location, index) => {
      const prefix = `locations.${index}.`;
      const path = location?.path;
      const validPath = typeof path === 'string' && path.startsWith('/') && !/[^A-Za-z0-9._~/-]/.test(path);
      if (!validPath || path.includes('//') || path.split('/').some(s => s === '.' || s === '..')) {
        throw failure(400, 'Enter a literal path such as /api.', prefix + 'path');
      }
      const normalized = path.replace(/\/$/, '') || '/';
      if (paths.has(normalized)) throw failure(400, 'This location already exists.', prefix + 'path');
      paths.add(normalized);
      return { path: normalized, ...target(location, prefix) };
    });
    return route;
  }
  await mkdir(dir, { recursive: true });
  const saved = await readFile(file, 'utf8').catch(e => { if (e.code === 'ENOENT') return '[]'; throw e; });
  const rows = JSON.parse(saved);
  if (!Array.isArray(rows)) throw Error('Invalid route store');
  for (const row of rows) { const r = validate(row); routes.set(r.name, r); }
  let pending = Promise.resolve();
  function commit(change) {
    const job = pending.then(async () => {
      const next = new Map(routes);
      const result = change(next);
      await writeFile(file + '.tmp', JSON.stringify([...next.values()]), { mode: 0o600, flush: true });
      await rename(file + '.tmp', file);
      routes = next;
      return result;
    });
    pending = job.catch(() => {});
    return job;
  }
  function set(next,input,original) {
    const route = validate(input,original);
    if (original && route.name !== original) next.delete(original);
    next.set(route.name,route);
    return route;
  }
  function requireRoute(name) {
    if (!routes.has(name)) throw failure(404,'Proxy not found.');
  }
  return {
    list: () => [...routes.values()], get: name => routes.get(name),
    add: input => commit(next => set(next,input)),
    edit: (name,input) => commit(next => { requireRoute(name); return set(next,input,name); }),
    remove: name => commit(next => { requireRoute(name); next.delete(name); })
  };
}
