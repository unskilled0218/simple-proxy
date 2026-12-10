import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createPrivateKey, randomBytes, X509Certificate } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const run = promisify(execFile);
const day = 86400000;
const openssl = (cwd, ...args) => run('openssl', args, { cwd, timeout: 60000 });
async function optional(file) {
  try { return await readFile(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}

async function authority(dir) {
  const caDir = join(dir, 'authority');
  try { await stat(caDir); } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    // A surviving leaf without its CA indicates a damaged store, not first startup.
    if (await optional(join(dir,'server.json'))) throw Error('Restore the missing TLS authority from backup');
    const stage = await mkdtemp(join(dir,'.ca-'));
    try {
      await openssl(stage,'req','-x509','-newkey','rsa:3072','-nodes','-sha256','-days','3650',
        '-subj','/CN=Simple Proxy Local CA','-keyout','ca.key','-out','ca.crt',
        '-addext','basicConstraints=critical,CA:TRUE,pathlen:0','-addext','keyUsage=critical,keyCertSign,cRLSign');
      await rename(stage,caDir);
    } finally { await rm(stage,{recursive:true,force:true}); }
  }
  const cert = new X509Certificate(await readFile(join(caDir,'ca.crt')));
  const key = await readFile(join(caDir,'ca.key'),'utf8');
  if (!cert.ca || !cert.checkPrivateKey(createPrivateKey(key))) throw Error('Invalid TLS authority');
  return { cert, key, dir: caDir };
}

async function issue(dir, domain, ca, days) {
  const stage = await mkdtemp(join(dir,'.leaf-'));
  try {
    await openssl(stage,'req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=Simple Proxy','-keyout','key','-out','csr');
    await writeFile(join(stage,'extensions'),`basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:${domain},DNS:*.${domain}\n`);
    await openssl(stage,'x509','-req','-in','csr','-CA',join(ca.dir,'ca.crt'),'-CAkey',join(ca.dir,'ca.key'),
      '-set_serial','0x'+randomBytes(16).toString('hex'),'-days',String(days),'-sha256','-extfile','extensions','-out','cert');
    const tls = { cert:await readFile(join(stage,'cert'),'utf8'), key:await readFile(join(stage,'key'),'utf8') };
    await writeFile(join(stage,'bundle'),JSON.stringify(tls),{mode:0o600,flush:true});
    await rename(join(stage,'bundle'),join(dir,'server.json'));
    return tls;
  } finally { await rm(stage,{recursive:true,force:true}); }
}

export async function certificates(env, domain) {
  const cert = await optional(env.TLS_CERT || '/tls/fullchain.pem');
  const key = await optional(env.TLS_KEY || '/tls/privkey.pem');
  if (cert || key || env.TLS_CERT || env.TLS_KEY) {
    if (!cert || !key) throw Error('Supply both TLS certificate and key');
    return { tls:{cert,key} };
  }
  const dir = resolve(env.DATA_DIR || '/data','tls');
  await mkdir(dir,{recursive:true,mode:0o700});
  const ca = await authority(dir);
  async function refresh(now = Date.now()) {
    const remaining = Date.parse(ca.cert.validTo)-now;
    if (remaining <= 0 || now < Date.parse(ca.cert.validFrom)) throw Error('TLS authority is outside its validity period');
    const days = Math.min(365,Math.floor(remaining/day));
    const rotate = days <= 30;
    const saved = await optional(join(dir,'server.json'));
    if (saved) {
      const tls = JSON.parse(saved), leaf = new X509Certificate(tls.cert);
      if (!leaf.verify(ca.cert.publicKey) || !leaf.checkPrivateKey(createPrivateKey(tls.key))) throw Error('Invalid saved TLS certificate');
      if (leaf.subjectAltName === `DNS:${domain}, DNS:*.${domain}` && Date.parse(leaf.validFrom) <= now && Date.parse(leaf.validTo) > now + (rotate ? 0 : 30*day)) {
        if (rotate) console.warn('TLS authority expires soon; arrange CA rotation');
        return tls;
      }
    }
    if (rotate) throw Error('TLS authority expires soon; rotate it before issuing a server certificate');
    return issue(dir,domain,ca,days);
  }
  return { tls:await refresh(), refresh, publicCA:ca.cert.toString(), caKey:ca.key };
}
