import test from 'node:test';
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import https from 'node:https';
import { certificates } from '../src/certificates.js';
import { createApp } from '../src/server.js';

test('managed CA persists across renewal and domain changes, and only its public certificate is downloadable', async t => {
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
    const request=(path,auth)=>new Promise((resolve,reject)=>{
      const req=https.get({hostname:'127.0.0.1',port:server.address().port,servername:'admin.h.l',ca:first.publicCA,headers:{host:'admin.h.l'},auth,agent:false,path},async res=>{
        let body='';for await(const part of res)body+=part;
        resolve({status:res.statusCode,body});
      });req.on('error',reject);
    });
    assert.equal((await request('/ca.crt')).status,401);
    assert.deepEqual(await request('/ca.crt','admin:fixture'),{status:200,body:first.publicCA});
    assert.equal((await request('/ca.key','admin:fixture')).status,404);
    const leaf=new X509Certificate(JSON.parse(await readFile(join(dir,'tls/server.json'))).cert);
    assert.ok(leaf.checkHost('h.l'));assert.ok(leaf.checkHost('photos.h.l'));assert.equal(leaf.checkHost('home.lan'),undefined);
  } finally {await new Promise(resolve=>server.close(resolve));}
  await rm(join(dir,'tls/authority/ca.key'));
  await assert.rejects(certificates(env,'h.l'),{code:'ENOENT'});
});
