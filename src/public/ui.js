const $ = id => document.getElementById(id);
const fields = ['name','ip','port','corsOrigin'];
let domain, editing;
const saveLabel = () => editing ? 'Save changes' : 'Create proxy';
function show(id) {
  for (const page of ['login','home','create','ready']) $(page).hidden = page !== id;
  $(id).querySelector('h1').focus();
}
const hostname = name => `${name}.${domain}`;
const addr = r => `${r.ip.includes(':') ? '['+r.ip+']' : r.ip}:${r.port}`;
function filterList() {
  const query=$('search').value.trim().toLowerCase();
  const rows=$('list').children;
  let visible=0;
  for (const row of rows) {
    row.hidden=!row.dataset.search.includes(query);
    if (!row.hidden) visible++;
  }
  $('listStatus').textContent=!rows.length ? 'No proxies yet. Add your first proxy.' : !visible ? 'No matching proxies.' : '';
}
$('search').oninput=filterList;
async function load() {
  $('search').disabled=true;
  show('home'); $('list').replaceChildren(); $('listStatus').textContent='Loading proxies…'; $('retry').hidden=true; $('add').disabled=true;
  try {
    const response = await fetch('/api/proxies');
    if (response.status === 401) { show('login'); $('password').focus(); return; }
    if (!response.ok) throw Error();
    const data = await response.json(); domain=data.domain;
    $('downloadCA').hidden=!data.hasLocalCA;
    $('downloadKey').hidden=!data.hasLocalCA;
    for (const r of data.routes.sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
      const row=document.createElement('li'), link=document.createElement('a'), detail=document.createElement('small');
      row.dataset.search=`${r.name} ${r.ip} ${r.port}`.toLowerCase();
      link.textContent=hostname(r.name); link.href=`https://${hostname(r.name)}`; detail.textContent=addr(r);
      const edit=document.createElement('button'), remove=document.createElement('button');
      edit.textContent='Edit'; edit.setAttribute('aria-label',`Edit ${hostname(r.name)}`); edit.onclick=()=>openForm(r);
      remove.textContent='Remove'; remove.setAttribute('aria-label',`Remove ${hostname(r.name)}`); remove.onclick=()=>removeRoute(r);
      row.append(link,detail,edit,' ',remove); $('list').append(row);
    }
    filterList(); $('search').disabled=false; $('add').disabled=false;
  } catch { $('listStatus').textContent='Could not load proxies.'; $('retry').hidden=false; }
}
function preview() { $('preview').textContent=$('name').value ? `https://${hostname($('name').value.toLowerCase())}` : `Domain: ${domain}`; }
async function removeRoute(r) {
  if (!window.confirm(`Remove ${hostname(r.name)}? New requests to this hostname will no longer be forwarded.`)) return;
  const buttons=[$('add'),...$('list').querySelectorAll('button')];
  for (const button of buttons) button.disabled=true;
  try {
    const response=await fetch(`/api/proxies/${r.name}`,{method:'DELETE'});
    if (!response.ok) throw Error();
    await load();
  } catch {
    $('listStatus').textContent=`Could not remove ${hostname(r.name)}. Refresh the list and try again.`;
    $('retry').hidden=false;
    for (const button of buttons) button.disabled=false;
  }
}
function clearErrors() {
  for (const key of fields) { $(key+'Error').textContent=''; $(key).removeAttribute('aria-invalid'); }
  $('saveStatus').textContent=''; $('save').textContent=saveLabel();
}
function busy(on) { for (const id of [...fields,'embed','locationEditor','save','cancel']) $(id).disabled=on; }
function addLocation(location = {}) {
  const row = $('locationRow').content.firstElementChild.cloneNode(true);
  for (const input of row.querySelectorAll('input')) input.value = location[input.name] ?? '';
  row.querySelector('button').onclick = () => { row.remove(); $('addLocation').focus(); };
  $('locations').append(row);
  return row;
}
$('addLocation').onclick = () => addLocation().querySelector('input').focus();
$('name').oninput=preview;
function showForm(route) {
  editing=route?.name;
  $('form').reset();
  $('embed').checked=route?.embed===true;
  $('locations').replaceChildren();
  for (const location of route?.locations || []) addLocation(location);
  if (route) for (const key of fields) $(key).value=route[key] ?? '';
  $('create').querySelector('h1').textContent=editing ? 'Edit HTTPS proxy' : 'Create HTTPS proxy';
  clearErrors(); preview(); show('create');
}
function openForm(route) {
  if (route) history.pushState({ view:'edit', route }, '', location.href);
  showForm(route);
}
$('add').onclick=()=>openForm();
$('loginForm').onsubmit=async event=>{
  event.preventDefault();
  const inputs=[$('username'),$('password')],button=$('loginButton');
  $('loginError').textContent=''; $('loginStatus').textContent='Logging in…';
  for (const input of inputs) input.disabled=true; button.disabled=true;
  try {
    const response=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:$('username').value.trim(),password:$('password').value})});
    const result=await response.json();
    if (!response.ok) throw Error(result.message || 'Could not log in.');
    $('password').value=''; $('loginStatus').textContent='';
    await load();
  } catch (error) {
    $('loginError').textContent=error.message || 'Could not log in.';
    $('loginStatus').textContent=''; $('password').focus(); $('password').select();
  } finally {
    for (const input of inputs) input.disabled=false; button.disabled=false;
  }
};
$('logout').onclick=async()=>{
  try { await fetch('/api/logout',{method:'POST'}); } catch {}
  $('password').value=''; $('loginError').textContent=''; $('loginStatus').textContent='';
  show('login'); $('password').focus();
};
$('downloadKey').onclick=()=>{
  if (!window.confirm(`Anyone with the CA private key can issue trusted certificates for ${domain}. Download it?`)) return;
  const link=document.createElement('a'); link.href='/ca.key'; link.download='ca.key'; link.click();
};
$('retry').onclick=load;
function goBack() {
  if (history.state?.view === 'edit') history.back();
  else load();
}
$('cancel').onclick=$('back').onclick=goBack;
window.addEventListener('popstate', event => {
  if (event.state?.view === 'edit') showForm(event.state.route);
  else load();
});
$('form').onsubmit=async event=>{
  event.preventDefault(); clearErrors(); busy(true); $('saveStatus').textContent=$('save').textContent=editing ? 'Saving…' : 'Creating…';
  const input={ name:$('name').value.trim(), ip:$('ip').value.trim(), port:/^\d+$/.test($('port').value) ? Number($('port').value) : null };
  input.corsOrigin = $('corsOrigin').value.trim();
  input.embed = $('embed').checked;
  input.locations = Array.from($('locations').children, row => {
    const { path, ip, port } = row.elements;
    return { path: path.value.trim(), ip: ip.value.trim(), port: /^\d+$/.test(port.value) ? Number(port.value) : null };
  });
  try {
    const response=await fetch(editing ? `/api/proxies/${editing}` : '/api/proxies',{method:editing ? 'PUT' : 'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
    const result=await response.json(); busy(false); $('saveStatus').textContent='';
    if (!response.ok) {
      if (!fields.includes(result.field)) {
        const match = /^locations\.(\d+)\.(path|ip|port)$/.exec(result.field);
        if (match) $('locations').children[match[1]]?.querySelector(`[name="${match[2]}"]`)?.focus();
        $('saveStatus').textContent = result.message || 'Could not save this proxy. Try again.';
        $('save').textContent = saveLabel();
        return;
      }
      $(result.field+'Error').textContent=result.message; $(result.field).setAttribute('aria-invalid','true'); $(result.field).focus(); $('save').textContent=saveLabel(); return;
    }
    const url=`https://${hostname(result.name)}`;
    $('address').textContent=url; $('open').href=url; $('target').textContent=`Target: ${addr(result)}`; show('ready');
  } catch { busy(false); $('saveStatus').textContent='Could not save this proxy. Try again.'; $('save').textContent='Try again'; $('save').focus(); }
};
load();
