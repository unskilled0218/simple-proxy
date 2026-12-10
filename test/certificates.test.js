import test from 'node:test';
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import https from 'node:https';
import { certificates } from '../src/certificates.js';
import { createApp } from '../src/server.js';

function send(port,path,{method='GET',headers={},body,ca}={}) {
  return new Promise((resolve,reject)=>{
    const req=https.request({hostname:'127.0.0.1',port,servername:'admin.h.l',...(ca ? {ca} : {rejectUnauthorized:false}),headers:{host:'admin.h.l',...headers},agent:false,path,method},async res=>{
      let text='';for await(const part of res)text+=part;
      resolve({status:res.statusCode,headers:res.headers,body:text});
    });req.on('error',reject);req.end(body);
  });
}
const login=(port,password,ca)=>send(port,'/api/login',{method:'POST',headers:{origin:'https://admin.h.l','content-type':'application/json'},body:JSON.stringify({username:'admin',password}),ca});
const cookieFrom=response=>response.headers['set-cookie'][0].split(';')[0];

test('relative store supports first issuance and restart during CA rotation', async t => {
  const dir = await mkdtemp(join(tmpdir(),'simple-ca-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const env = { DATA_DIR:relative(process.cwd(),dir) };
  const first = await certificates(env,'home.lan');
  // Preserve the issuer identity but shorten its lifetime independently of the leaf.
  function setAuthorityLifetime(days) {
    execFileSync('openssl',['req','-x509','-key','ca.key','-days',String(days),'-subj','/CN=Simple Proxy Local CA','-addext','basicConstraints=critical,CA:TRUE,pathlen:0','-out','ca.crt'],{cwd:join(dir,'tls/authority')});
  }
  setAuthorityLifetime(20);
  const restarted = await certificates(env,'home.lan');
  assert.deepEqual(restarted.tls,first.tls);
  await assert.rejects(certificates(env,'other.lan'),/before issuing/);
  await assert.rejects(restarted.refresh(Date.parse(new X509Certificate(restarted.publicCA).validTo)),/outside its validity period/);
  setAuthorityLifetime(370);
  const longerCA = await certificates(env,'home.lan');
  await assert.rejects(longerCA.refresh(Date.parse(new X509Certificate(first.tls.cert).validTo)),/before issuing/);
});

test('managed CA persists across renewal and domain changes, and its certificate and key are downloadable', async t => {
  const dir = await mkdtemp(join(tmpdir(),'simple-ca-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const env = { DATA_DIR:dir, BASE_DOMAIN:'h.l', ADMIN_PASSWORD:'fixture', ALLOWED_NETWORKS:'127.0.0.1/32' };
  const first = await certificates(env,'home.lan');
  assert.deepEqual((await certificates(env,'home.lan')).tls,first.tls);
  const old = new X509Certificate(first.tls.cert);
  const renewed = new X509Certificate((await first.refresh(Date.parse(old.validTo)-86400000)).cert);
  assert.notEqual(renewed.serialNumber,old.serialNumber);
  const root = new X509Certificate(first.publicCA);
  assert.ok(renewed.verify(root.publicKey));
  const server = await createApp(env);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const port=server.address().port;
    const anonymous=await send(port,'/api/proxies',{ca:first.publicCA});
    assert.equal(anonymous.status,401);
    assert.equal(anonymous.headers['www-authenticate'],undefined);
    const page=await send(port,'/',{ca:first.publicCA});
    assert.equal(page.status,200);assert.match(page.body,/id="loginForm"/);
    assert.equal((await send(port,'/ui.js',{ca:first.publicCA})).status,200);
    const wrong=await login(port,'wrong',first.publicCA);
    assert.equal(wrong.status,401);assert.equal(wrong.headers['set-cookie'],undefined);
    const authenticated=await login(port,'fixture',first.publicCA);
    assert.equal(authenticated.status,200);
    const header=authenticated.headers['set-cookie'][0];
    for (const flag of ['HttpOnly','Secure','SameSite=Strict','Path=/']) assert.match(header,new RegExp(flag));
    const cookie=cookieFrom(authenticated);
    const keyAnonymous=await send(port,'/ca.key',{ca:first.publicCA});
    assert.equal(keyAnonymous.status,401);
    assert.equal(keyAnonymous.headers['www-authenticate'],undefined);
    assert.equal((await send(port,'/ca.crt',{ca:first.publicCA})).status,401);
    const certResponse=await send(port,'/ca.crt',{headers:{Cookie:cookie},ca:first.publicCA});
    assert.equal(certResponse.status,200);assert.equal(certResponse.body,first.publicCA);
    const caKey=await readFile(join(dir,'tls/authority/ca.key'),'utf8');
    const keyResponse=await send(port,'/ca.key',{headers:{Cookie:cookie},ca:first.publicCA});
    assert.equal(keyResponse.status,200);assert.equal(keyResponse.body,caKey);
    const logout=await send(port,'/api/logout',{method:'POST',headers:{origin:'https://admin.h.l',Cookie:cookie},ca:first.publicCA});
    assert.equal(logout.status,200);assert.match(logout.headers['set-cookie'][0],/Max-Age=0/);
    assert.equal((await send(port,'/api/proxies',{headers:{Cookie:cookie},ca:first.publicCA})).status,401);
    const leaf=new X509Certificate(JSON.parse(await readFile(join(dir,'tls/server.json'))).cert);
    assert.ok(leaf.checkHost('h.l'));assert.ok(leaf.checkHost('photos.h.l'));assert.equal(leaf.checkHost('home.lan'),undefined);
  } finally {await new Promise(resolve=>server.close(resolve));}
  await rm(join(dir,'tls/authority/ca.key'));
  await assert.rejects(certificates(env,'h.l'),{code:'ENOENT'});
});

test('user-supplied TLS does not expose a CA key or certificate', async t => {
  const dir = await mkdtemp(join(tmpdir(),'simple-ca-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const cert=join(dir,'cert.pem'), key=join(dir,'key.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-subj','/CN=user','-keyout',key,'-out',cert,'-days','1'],{stdio:'ignore'});
  const env={DATA_DIR:dir,TLS_CERT:cert,TLS_KEY:key,BASE_DOMAIN:'h.l',ADMIN_PASSWORD:'fixture',ALLOWED_NETWORKS:'127.0.0.1/32'};
  const server=await createApp(env);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const port=server.address().port;
    const cookie=cookieFrom(await login(port,'fixture'));
    assert.equal((await send(port,'/ca.key',{headers:{Cookie:cookie}})).status,404);
    assert.equal((await send(port,'/ca.crt',{headers:{Cookie:cookie}})).status,404);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
