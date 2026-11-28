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
  const routes = new Map();
  const file = join(dir, 'routes.json');
  function validate(input) {
    const name = typeof input?.name === 'string' ? input.name.toLowerCase() : '';
    if (!label.test(name) || name === 'admin') throw failure(400, 'Enter one DNS label other than admin.', 'name');
    if (routes.has(name)) throw failure(409, 'This name is already in use.', 'name');
    const { ip, port } = input;
    if (typeof ip !== 'string' || ip.includes('%') || !isIP(ip) || !allowed.check(ip, isIP(ip) === 4 ? 'ipv4' : 'ipv6')) throw failure(400, 'Enter an IP in an allowed network.', 'ip');
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw failure(400, 'Enter a port from 1 to 65535.', 'port');
    return { name, ip, port };
  }
  await mkdir(dir, { recursive: true });
  const saved = await readFile(file, 'utf8').catch(e => { if (e.code === 'ENOENT') return '[]'; throw e; });
  const rows = JSON.parse(saved);
  if (!Array.isArray(rows)) throw Error('Invalid route store');
  for (const row of rows) { const r = validate(row); routes.set(r.name, r); }
  let pending = Promise.resolve();
  return {
    list: () => [...routes.values()], get: name => routes.get(name),
    add(input) {
      const job = pending.then(async () => {
        const r = validate(input);
        await writeFile(file + '.tmp', JSON.stringify([...routes.values(), r]), { mode: 0o600, flush: true });
        await rename(file + '.tmp', file);
        routes.set(r.name, r);
        return r;
      });
      pending = job.catch(() => {});
      return job;
    }
  };
}
