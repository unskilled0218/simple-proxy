// Run against the workspace Playwright service; the API fixture isolates UI state transitions.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const browser=await chromium.connect(process.env.PW_TEST_CONNECT_WS_ENDPOINT);
try {
  for (const width of [360,760]) {
    const page=await browser.newPage({viewport:{width,height:820}});
    let listFailed=false,saveFailed=false,keyRequests=0,loggedIn=false;
    const rows=[];
    await page.route('https://*.example.test/**',async route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.hostname!=='admin.example.test') return route.fulfill({body:'Service opened'});
      if(url.pathname==='/api/login') {
        loggedIn=req.postDataJSON().password==='fixture';
        return loggedIn?route.fulfill({json:{ok:true}}):route.fulfill({status:401,json:{field:'password',message:'Incorrect password.'}});
      }
      if(url.pathname==='/api/logout'){loggedIn=false;return route.fulfill({json:{ok:true}});}
      if(!loggedIn && url.pathname.startsWith('/api/proxies')) return route.fulfill({status:401,json:{message:'Authentication required.'}});
      if(url.pathname.startsWith('/api/proxies/')) {
        const index=rows.findIndex(r=>r.name===url.pathname.split('/').pop());
        if(index<0) return route.fulfill({status:404});
        if(req.method()==='DELETE'){rows.splice(index,1);return route.fulfill({status:204});}
        if(req.method()==='PUT'){rows[index]=req.postDataJSON();return route.fulfill({json:rows[index]});}
      }
      if(url.pathname==='/ca.key'){keyRequests++;return route.fulfill({body:'',contentType:'application/x-pem-file'});}
      if(url.pathname!=='/api/proxies') {
        const file={'/':'index.html','/ui.css':'ui.css','/ui.js':'ui.js'}[url.pathname];
        if(!file)return route.fulfill({status:404});
        return route.fulfill({body:await readFile(new URL('../src/public/'+file,import.meta.url)),contentType:{'index.html':'text/html','ui.css':'text/css','ui.js':'text/javascript'}[file]});
      }
      if(req.method()==='GET') {
        if(!listFailed){listFailed=true;return route.fulfill({status:503});}
        return route.fulfill({json:{domain:'example.test',routes:rows,hasLocalCA:true}});
      }
      const r=req.postDataJSON();
      const field=rows.some(x=>x.name===r.name)?'name':r.ip!=='192.0.2.10'?'ip':r.port!==8080?'port':null;
      if(field)return route.fulfill({status:400,json:{field,message:'Check '+field}});
      if(!saveFailed){saveFailed=true;return route.fulfill({status:503});}
      rows.push(r);return route.fulfill({status:201,json:r});
    });
    await page.goto('https://admin.example.test');
    await page.locator('#login h1:focus').waitFor();
    await page.locator('#password').fill('wrong');await page.locator('#loginButton').click();
    await page.getByText('Incorrect password.',{exact:false}).waitFor();
    await page.locator('#password').fill('fixture');await page.locator('#loginButton').click();
    await page.getByText('Retry',{exact:true}).click();
    await page.getByText('No proxies yet.',{exact:false}).waitFor();
    const downloadKey=page.getByRole('button',{name:'Download CA key'});
    page.once('dialog',dialog=>dialog.dismiss());await downloadKey.click();
    assert.equal(keyRequests,0);
    const keyRequest=page.waitForRequest('**/ca.key');
    page.once('dialog',dialog=>dialog.accept());await downloadKey.click();
    await keyRequest;assert.equal(keyRequests,1);
    await page.locator('#add').click();await page.locator('#name').fill('photos');
    await page.locator('#save').click();await page.locator('#ip:focus').waitFor();await page.locator('#ip').fill('192.0.2.10');
    await page.locator('#save').click();await page.locator('#port:focus').waitFor();await page.locator('#port').fill('8080');
    await page.locator('#port').press('Enter');await page.getByText('Try again',{exact:true}).click();
    await page.locator('#ready h1:focus').waitFor();await page.locator('#back').click();await page.locator('#list a').waitFor();
    await page.locator('#add').click();await page.locator('#name').fill('photos');await page.locator('#save').click();await page.locator('#name:focus').waitFor();
    await page.locator('#cancel').click();await page.locator('#list a').click();assert.equal(page.url(),'https://photos.example.test/');
    await page.goto('https://admin.example.test');
    const listURL=page.url(),historyLength=await page.evaluate(()=>history.length);
    await page.getByRole('button',{name:'Edit photos.example.test'}).click();
    assert.equal(await page.locator('#port').inputValue(),'8080');
    assert.equal(await page.evaluate(()=>history.state?.view),'edit');
    assert.equal(await page.evaluate(()=>history.length),historyLength+1);
    await page.goBack();await page.locator('#list a').waitFor();
    assert.equal(page.url(),listURL);assert.equal(await page.locator('#create').isVisible(),false);
    await page.goForward();await page.locator('#create').waitFor();
    assert.equal(await page.locator('#port').inputValue(),'8080');
    assert.equal(await page.evaluate(()=>history.state?.view),'edit');
    await page.getByRole('button',{name:'Add location'}).click();
    await page.getByLabel('Path',{exact:true}).fill('/api');
    await page.getByLabel('Location target IP').fill('192.0.2.11');
    await page.getByLabel('Location port').fill('8081');
    await page.getByLabel('Allowed CORS origin').fill('https://ha.example.test');
    const embed=page.getByLabel('Allow embedding in iframes');
    assert.equal(await embed.isChecked(),false);await embed.check();
    await page.locator('#name').fill('album');await page.getByText('Save changes',{exact:true}).click();
    await page.locator('#back').click();
    await page.getByRole('button',{name:'Edit album.example.test'}).click();
    assert.equal(await page.getByLabel('Path',{exact:true}).inputValue(),'/api');
    assert.equal(await page.getByLabel('Allowed CORS origin').inputValue(),'https://ha.example.test');
    assert.equal(await embed.isChecked(),true);
    await embed.uncheck();
    await page.getByLabel('Allowed CORS origin').fill('');
    assert.deepEqual(rows[0].locations,[{path:'/api',ip:'192.0.2.11',port:8081}]);
    await page.getByRole('button',{name:'Remove location'}).click();
    await page.getByText('Save changes',{exact:true}).click();
    await page.locator('#back').click();
    assert.deepEqual(rows[0].locations,[]);
    assert.equal(rows[0].corsOrigin,'');
    assert.equal(rows[0].embed,false);
    const remove=page.getByRole('button',{name:'Remove album.example.test'});
    page.once('dialog',dialog=>dialog.dismiss());await remove.click();
    assert.equal(rows.length,1);
    page.once('dialog',dialog=>dialog.accept());await remove.click();await page.getByText('No proxies yet.',{exact:false}).waitFor();
    rows.push({name:'zebra',ip:'192.0.2.15',port:8080},{name:'alpha',ip:'192.0.2.16',port:8080},{name:'media',ip:'2001:db8::4',port:9000});
    await page.reload();
    const search=page.getByRole('searchbox'), matches=page.locator('#list li:visible a');
    for(const [query,expected] of [['',['alpha','media','zebra']],[' ALP ',['alpha']],['DB8',['media']],['8080',['alpha','zebra']],['missing',[]],['',['alpha','media','zebra']]]) {
      await search.fill(query);
      assert.deepEqual(await matches.allTextContents(),expected.map(name=>`${name}.example.test`));
      if(!expected.length) await page.getByText('No matching proxies.').waitFor();
    }
    await page.getByRole('button',{name:'Log out'}).click();
    await page.locator('#login h1:focus').waitFor();assert.equal(loggedIn,false);
    await page.close();console.log(`Passed dashboard flow at ${width}px`);
  }
} finally {await browser.close();}
