import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import { once, EventEmitter } from 'node:events';
import WebSocket, { WebSocketServer } from 'ws';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.js';
import { openRoutes } from '../src/routes.js';
import { stripEmbedFrames } from '../src/embed.js';

async function temp(t) { const dir=await mkdtemp(join(tmpdir(),'proxy-test-')); t.after(()=>rm(dir,{recursive:true,force:true})); return dir; }
async function listen(t,s) { await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve)); t.after(()=>new Promise(resolve=>s.close(resolve))); return s.address().port; }
function login(port,ca,password,host='admin.example.test') {
  return new Promise((resolve,reject)=>{
    const req=https.request({hostname:'127.0.0.1',port,servername:host,ca,path:'/api/login',method:'POST',agent:false,headers:{host,origin:`https://${host}`,'content-type':'application/json'}},async res=>{
      let text='';for await(const piece of res)text+=piece;
      resolve({status:res.statusCode,headers:res.headers,body:text});
    });req.on('error',reject);req.end(JSON.stringify({username:'admin',password}));
  });
}
const sessionCookie=response=>response.headers['set-cookie'][0].split(';')[0];

test('route creation is unique, persistent, and fails closed on write errors',async t=>{
  const dir=await temp(t), networks='127.0.0.1/32', store=await openRoutes(dir,networks);
  const r={name:'Photos',ip:'127.0.0.1',port:8080};
  const results=await Promise.allSettled([store.add(r),store.add(r)]);
  assert.equal(results[0].value.name,'photos'); assert.equal(results[1].reason.status,409);
  const restored=await openRoutes(dir,networks); assert.deepEqual(restored.list(),store.list());
  for(const invalid of [{name:'admin'},{name:'bad.name'},{ip:'invalid'},{ip:'192.0.2.1'},{port:65536}]) await assert.rejects(store.add({...r,name:'test',...invalid}),{status:400});
  await mkdir(join(dir,'routes.json.tmp'));
  await assert.rejects(store.add({...r,name:'other'})); assert.equal(store.get('other'),undefined);
  await assert.rejects(store.edit('photos',{...r,name:'renamed'}));
  await assert.rejects(store.remove('photos'));
  assert.deepEqual(store.list(),restored.list());
  assert.deepEqual((await openRoutes(dir,networks)).list(),restored.list());
});

test('custom locations survive legacy edits and reject invalid changes atomically', async t => {
  const dir = await temp(t), networks = '127.0.0.1/32';
  const store = await openRoutes(dir, networks);
  const route = {name:'app', ip:'127.0.0.1', port:80};
  const location = {path:'/api', ip:route.ip, port:81};
  await store.add({...route, locations:[location]});
  for (const invalid of [{ip:'192.0.2.1'}, {port:0}, {path:'api'}, {path:'/api?q'}, {path:'/api/'}]) {
    await assert.rejects(store.edit('app', {...route, locations:[location, {...location, path:'/other', ...invalid}]}), {status:400});
  }
  await store.edit('app', {...route, name:'renamed'});
  assert.deepEqual((await openRoutes(dir, networks)).get('renamed').locations, [location]);
  await store.edit('renamed', {...route, locations:[]});
  assert.deepEqual((await openRoutes(dir, networks)).get('app').locations, []);
});

test('iframe embedding removes framing headers only when enabled', async t => {
  const dir = await temp(t);
  const policy = "default-src 'self'; frame-ancestors 'self' https://ha.example.test; script-src 'self'";
  const upstream = http.createServer((req, res) => {
    res.writeHead(200, {'x-frame-options':'DENY', 'content-security-policy':policy});
    res.end('framed');
  });
  const route = {name:'app', ip:'127.0.0.1', port:await listen(t, upstream)};
  const networks = '127.0.0.1/32';
  const store = await openRoutes(dir, networks);
  await store.add({...route, embed:true});
  await store.add({...route, name:'plain'});
  await store.edit('app', route);
  assert.equal((await openRoutes(dir, networks)).get('app').embed, true);
  for (const embed of ['TRUE', 'yes', 1, {}, []]) {
    await assert.rejects(store.edit('app', {...route, embed}), {status:400, field:'embed'});
  }
  await store.edit('app', {...route, embed:false});
  const cleared = JSON.parse(await readFile(join(dir, 'routes.json'), 'utf8')).find(row => row.name === 'app');
  assert.equal(cleared.embed, undefined);
  const location = {path:'/api', ip:route.ip, port:route.port};
  await store.edit('app', {...route, embed:'true', locations:[location]});
  assert.deepEqual((await openRoutes(dir, networks)).get('app'), {...route, embed:true, locations:[location]});
  const port = await listen(t, await createApp({BASE_DOMAIN:'example.test', ADMIN_PASSWORD:'test', DATA_DIR:dir, ALLOWED_NETWORKS:networks}));
  const ca = await readFile(join(dir, 'tls/authority/ca.crt'));
  async function request(name, path = '/', headers = {}) {
    const host = name + '.example.test';
    return new Promise((resolve, reject) => {
      const req = https.request({hostname:'127.0.0.1', port, servername:host, ca, path, headers:{host, ...headers}}, res => {
        res.resume();
        res.on('end', () => resolve(res));
      });
      req.on('error', reject);
      req.end();
    });
  }
  for (const path of ['/', '/api/users']) {
    const response = await request('app', path);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['x-frame-options'], undefined);
    assert.equal(response.headers['content-security-policy'], "default-src 'self'; script-src 'self'");
  }
  const plain = await request('plain', '/');
  assert.equal(plain.headers['x-frame-options'], 'DENY');
  assert.equal(plain.headers['content-security-policy'], policy);
  const cookie = sessionCookie(await login(port, ca, 'test'));
  const admin = await request('admin', '/api/proxies', {cookie});
  assert.equal(admin.statusCode, 200);
  assert.match(admin.headers['content-security-policy'], /frame-ancestors 'none'/);
});

test('iframe header rewrite handles mixed-case and array values', () => {
  const proxy = new EventEmitter();
  const mark = stripEmbedFrames(proxy);
  const response = {};
  mark(response);
  const upstream = {headers:{
    'X-Frame-Options':'DENY',
    'Content-Security-Policy':["frame-ancestors 'none'", "default-src 'self'; frame-ancestors *; img-src *"]
  }};
  proxy.emit('proxyRes', upstream, {}, response);
  assert.equal(upstream.headers['X-Frame-Options'], undefined);
  assert.deepEqual(upstream.headers['Content-Security-Policy'], ["default-src 'self'; img-src *"]);
});

test('Immich host enforces its configured dashboard origin', async t => {
  const dir = await temp(t);
  const origin = 'https://ha.example.test:8123';
  const upstream = http.createServer((req, res) => {
    res.writeHead(req.headers['x-api-key'] === 'fixture' ? 200 : 401, {vary:'Accept-Encoding', 'access-control-allow-origin':'*'});
    res.end(req.method + ' ' + req.url);
  });
  const route = {name:'immich', ip:'127.0.0.1', port:await listen(t, upstream)};
  const networks = '127.0.0.1/32';
  const store = await openRoutes(dir, networks);
  await store.add({...route, corsOrigin:origin});
  for (const invalid of ['*', 'null', origin + '/api', 'https://user@ha.test', ['https://ha.test']]) {
    await assert.rejects(store.edit(route.name, {...route, corsOrigin:invalid}), {field:'corsOrigin'});
  }
  await store.edit(route.name, route);
  await store.add({...route, name:'plain', corsOrigin:origin});
  await store.edit('plain', {...route, name:'plain', corsOrigin:''});
  await store.add({...route, name:'offline', port:1, corsOrigin:origin});
  const port = await listen(t, await createApp({BASE_DOMAIN:'example.test', ADMIN_PASSWORD:'test', DATA_DIR:dir, ALLOWED_NETWORKS:networks}));
  const ca = await readFile(join(dir, 'tls/authority/ca.crt'));
  async function request(name, method, headers) {
    const host = name + '.example.test';
    return new Promise((resolve, reject) => {
      const req = https.request({hostname:'127.0.0.1', port, servername:host, ca, path:'/api/assets', method, headers:{host, ...headers}}, res => {
        res.resume();
        res.on('end', () => resolve(res));
      });
      req.on('error', reject);
      req.end();
    });
  }
  const grant = 'access-control-allow-origin';
  const preflight = {origin, 'access-control-request-method':'POST', 'access-control-request-headers':'Content-Type, X-Api-Key'};
  const permitted = await request('immich', 'OPTIONS', preflight);
  assert.equal(permitted.statusCode, 204);
  assert.equal(permitted.headers[grant], origin);
  assert.equal(permitted.headers['access-control-allow-methods'], 'GET, POST');
  assert.match(permitted.headers['access-control-allow-headers'], /x-api-key/i);
  for (const override of [{origin:'https://other.test'}, {'access-control-request-method':'DELETE'}, {'access-control-request-headers':'Authorization'}]) {
    const denied = await request('immich', 'OPTIONS', {...preflight, ...override});
    assert.equal(denied.statusCode, 403);
    assert.equal(denied.headers[grant], undefined);
  }
  for (const method of ['GET','POST']) {
    const actual = await request('immich', method, {origin});
    assert.equal(actual.statusCode, 401);
    assert.equal(actual.headers[grant], origin);
    assert.equal(actual.headers.vary, 'Accept-Encoding, Origin');
  }
  const image = await request('immich', 'GET', {origin, 'x-api-key':'fixture'});
  assert.equal(image.statusCode, 200);
  assert.equal(image.headers[grant], origin);
  const denied = await request('immich', 'GET', {origin:'https://other.test'});
  assert.equal(denied.headers[grant], undefined);
  assert.match(denied.headers.vary, /Origin/);
  assert.equal((await request('immich', 'OPTIONS', {origin})).statusCode, 401);
  assert.equal((await request('plain', 'OPTIONS', preflight)).headers[grant], '*');
  const failed = await request('offline', 'GET', {origin});
  assert.equal(failed.statusCode, 502);
  assert.equal(failed.headers[grant], origin);
});

test('trusted HTTPS dashboard and host routing',async t=>{
  const dir=await temp(t), cert=join(dir,'cert.pem'), key=join(dir,'key.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=*.example.test','-addext','subjectAltName=DNS:*.example.test','-out',cert,'-keyout',key],{stdio:'ignore'});
  const port=await listen(t,await createApp({BASE_DOMAIN:'example.test',ADMIN_PASSWORD:'fixture',ALLOWED_NETWORKS:'127.0.0.1/32',DATA_DIR:dir,TLS_CERT:cert,TLS_KEY:key}));
  const ca=await readFile(cert), origin='https://admin.example.test';
  const cookie=sessionCookie(await login(port,ca,'fixture'));
  const options=host=>({hostname:'127.0.0.1',port,servername:host,ca,agent:false});
  async function request(name,path,body,extra={},method=body?'POST':'GET') {
    const host=name+'.example.test';
    return new Promise((resolve,reject)=>{const req=https.request({...options(host),path,method,headers:{host,cookie,origin,'content-type':'application/json',...extra}},async res=>{let text='';for await(const piece of res)text+=piece;resolve([res.statusCode,text]);});req.on('error',reject);req.end(body&&JSON.stringify(body));});
  }
  assert.equal((await request('admin','/api/proxies',undefined,{cookie:''}))[0],401);
  assert.equal((await request('admin','/api/proxies',{}, {origin:'https://photos.example.test'}))[0],403);
  for (const name of ['photos','music']) {
    const publicOrigin=req=>`${req.headers['x-forwarded-proto']}://${req.headers.host}`;
    const upstream=http.createServer((req,res)=>res.end(req.url==='/origin' ? publicOrigin(req) : name+req.url));
    const ws=new WebSocketServer({server:upstream,path:'/events'});
    ws.on('connection',(peer,req)=>peer.on('message',data=>peer.send(`${name}:${publicOrigin(req)}:${data}`)));
    const targetPort=await listen(t,upstream);
    assert.equal((await request('admin','/api/proxies',{name,ip:'127.0.0.1',port:targetPort}))[0],201);
    assert.deepEqual(await request(name,'/api/proxies?q=1'),[200,name+'/api/proxies?q=1']);
    for (const headers of [{},{'x-forwarded-proto':'http'}]) {
      assert.deepEqual(await request(name,'/origin',undefined,headers),[200,`https://${name}.example.test`]);
    }
  }
  const host='photos.example.test';
  const routes = JSON.parse((await request('admin','/api/proxies'))[1]).routes;
  const photos = routes.find(r => r.name === 'photos');
  const musicTarget = routes.find(r => r.name === 'music');
  const locations = [
    {path:'/api/private', ip:photos.ip, port:photos.port},
    ...['/api', '/events'].map(path => ({path, ip:musicTarget.ip, port:musicTarget.port}))
  ];
  assert.equal((await request('admin','/api/proxies/photos',{...photos, locations},{},'PUT'))[0],200);
  for (const [path, target] of [['/api?q=1','music'], ['/api/users','music'], ['/api/private/list','photos'], ['/apix','photos'], ['/other?q=/api','photos']]) {
    assert.deepEqual(await request('photos',path),[200,target+path]);
  }
  const client=new WebSocket(`wss://127.0.0.1:${port}/events`,{servername:host,ca,headers:{host,'x-forwarded-proto':'http'},handshakeTimeout:5000});
  try {
    await once(client,'open');
    const reply=once(client,'message',{signal:AbortSignal.timeout(5000)});
    client.send('hello');
    assert.equal(String((await reply)[0]),`music:https://${host}:hello`);
  } finally { client.terminate(); }
  assert.equal((await request('unknown','/'))[0],404);
  assert.equal((await request('admin','/api/proxies',{name:'offline',ip:'127.0.0.1',port:1}))[0],201);
  assert.equal((await request('offline','/'))[0],502);
  const path='/api/proxies/photos';
  const music=JSON.parse((await request('admin','/api/proxies'))[1]).routes.find(r=>r.name==='music');
  assert.equal((await request('admin',path,music,{},'PUT'))[0],409);
  assert.equal((await request('admin',path,undefined,{origin:'https://music.example.test'},'DELETE'))[0],403);
  assert.equal((await request('admin',path,{...music,name:'records',locations:[]}, {},'PUT'))[0],200);
  assert.equal((await request('photos','/'))[0],404);
  assert.deepEqual(await request('records','/'),[200,'music/']);
  const reopen=()=>openRoutes(dir,'127.0.0.1/32');
  assert.deepEqual((await reopen()).get('records'),{...music,name:'records',locations:[]});
  assert.equal((await request('admin','/api/proxies/records',undefined,{},'DELETE'))[0],204);
  assert.equal((await request('records','/'))[0],404);
  assert.equal((await reopen()).get('records'),undefined);
});
