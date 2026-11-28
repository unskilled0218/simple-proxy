const $ = id => document.getElementById(id);
const fields = ['name','ip','port'];
let domain;
function show(id) {
  for (const page of ['home','create','ready']) $(page).hidden = page !== id;
  $(id).querySelector('h1').focus();
}
const hostname = name => `${name}.${domain}`;
const addr = r => `${r.ip.includes(':') ? '['+r.ip+']' : r.ip}:${r.port}`;
async function load() {
  show('home'); $('list').replaceChildren(); $('listStatus').textContent='Loading proxies…'; $('retry').hidden=true; $('add').disabled=true;
  try {
    const response = await fetch('/api/proxies');
    if (!response.ok) throw Error();
    const data = await response.json(); domain=data.domain;
    $('downloadCA').hidden=!data.hasLocalCA;
    for (const r of data.routes) {
      const row=document.createElement('li'), link=document.createElement('a'), detail=document.createElement('small');
      link.textContent=hostname(r.name); link.href=`https://${hostname(r.name)}`; detail.textContent=addr(r);
      row.append(link,detail); $('list').append(row);
    }
    $('listStatus').textContent=data.routes.length ? '' : 'No proxies yet. Add your first proxy.'; $('add').disabled=false;
  } catch { $('listStatus').textContent='Could not load proxies.'; $('retry').hidden=false; }
}
function preview() { $('preview').textContent=$('name').value ? `https://${hostname($('name').value.toLowerCase())}` : `Domain: ${domain}`; }
function clearErrors() {
  for (const key of fields) { $(key+'Error').textContent=''; $(key).removeAttribute('aria-invalid'); }
  $('saveStatus').textContent=''; $('save').textContent='Create proxy';
}
function busy(on) { for (const id of [...fields,'save','cancel']) $(id).disabled=on; }
$('name').oninput=preview;
$('add').onclick=()=>{ $('form').reset(); clearErrors(); preview(); show('create'); };
$('retry').onclick=$('cancel').onclick=$('back').onclick=load;
$('form').onsubmit=async event=>{
  event.preventDefault(); clearErrors(); busy(true); $('saveStatus').textContent='Creating…'; $('save').textContent='Creating…';
  const input={ name:$('name').value.trim(), ip:$('ip').value.trim(), port:/^\d+$/.test($('port').value) ? Number($('port').value) : null };
  try {
    const response=await fetch('/api/proxies',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
    const result=await response.json(); busy(false); $('saveStatus').textContent='';
    if (!response.ok) {
      if (!fields.includes(result.field)) throw Error();
      $(result.field+'Error').textContent=result.message; $(result.field).setAttribute('aria-invalid','true'); $(result.field).focus(); $('save').textContent='Create proxy'; return;
    }
    const url=`https://${hostname(result.name)}`;
    $('address').textContent=url; $('open').href=url; $('target').textContent=`Target: ${addr(result)}`; show('ready');
  } catch { busy(false); $('saveStatus').textContent='Could not save this proxy. Try again.'; $('save').textContent='Try again'; $('save').focus(); }
};
load();
