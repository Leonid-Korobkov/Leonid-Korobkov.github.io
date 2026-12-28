import assert from 'node:assert/strict';
const {chromium,webkit,devices}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseURL=process.env.TEST_URL||'http://127.0.0.1:4336';
for(const [engine, options] of [[chromium,{viewport:{width:1440,height:900}}],[webkit,{...devices['iPhone 13 Pro']}]]){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    const page=await browser.newPage({baseURL,...options});await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.testShare=data}})});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    await page.goto('/');assert.equal(await page.locator('.thumb').count(),10);await page.locator('.preloader').waitFor({state:'hidden'});
    assert.ok(await noOverflow());assert.equal(await page.locator('#preview-screen img').count(),1);
    await page.locator('#pause').click();await page.evaluate(()=>{const buttons=[...document.querySelectorAll('.thumb')];buttons[4].click();buttons[7].click();buttons[9].click()});
    await page.waitForFunction(()=>document.querySelector('#hero-num').textContent==='10 / 10'&&document.querySelectorAll('#preview-screen img').length===1);
    assert.equal(await page.locator('.thumb[aria-pressed=true]').getAttribute('data-slide'),'9');
    const thumb=await page.locator('.thumb[aria-pressed=true]').boundingBox(),window=await page.locator('.thumb-window').boundingBox();assert.ok(thumb.x>=window.x&&thumb.x+thumb.width<=window.x+window.width+1);
    if(engine===webkit){const cta=await page.locator('.inquiry').boundingBox();await page.locator('.menu-toggle').click();await page.waitForFunction(()=>document.querySelector('.site-header').classList.contains('open'));const open=await page.locator('.inquiry').boundingBox();assert.ok(Math.abs(cta.x-open.x)<1);await page.locator('.menu-toggle').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-open'));}
    await page.locator('#work').evaluate(el=>scrollTo({top:el.offsetTop+100,behavior:'instant'}));await page.waitForTimeout(500);
    await page.locator('[data-filter=all]').evaluate(el=>el.click());
    const height=await page.locator('.projects-grid-size').evaluate(el=>{const a=el.getAnimations().find(a=>a.effect.getKeyframes().some(k=>k.height));return a?.effect.getKeyframes().map(k=>parseFloat(k.height))});assert.ok(height&&height[1]>height[0]);
    await page.locator('[data-filter=bots]').evaluate(el=>el.click());await page.waitForFunction(()=>!document.querySelector('.projects-grid-size').hasAttribute('data-filter-sizing'));assert.ok(await page.locator('.project:not([hidden])').count()>0);assert.ok(await page.locator('.project:not([hidden])').count()<32);assert.ok(await noOverflow());
    await page.locator('.project:not([hidden]) .project-visual').first().click();await page.locator('dialog[open]').waitFor();assert.equal(await page.locator('.detail-share').count(),1);await page.locator('.detail-share').click();await page.waitForFunction(()=>window.testShare);const share=new URL((await page.evaluate(()=>window.testShare)).url);assert.equal(share.searchParams.get('utm_medium'),'share');assert.ok(share.searchParams.has('project'));await page.locator('.detail-close').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
    const pos=await page.evaluate(()=>scrollY);await page.reload();await page.locator('.preloader').waitFor({state:'hidden'});assert.equal(await page.locator('[data-filter=bots]').getAttribute('aria-pressed'),'true');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-pos)<30);
    await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));await page.waitForTimeout(500);const footer=await page.locator('.contact').boundingBox();assert.ok(footer.y<1&&footer.y+footer.height>=await page.evaluate(()=>innerHeight)-2);
    await page.goto('/?project=1&utm_source=portfolio&utm_medium=share');await page.locator('dialog[open]').waitFor();assert.equal(await page.locator('#detail-title').textContent(),'Skynora');await page.locator('.detail-close').click();await page.locator('dialog[open]').waitFor({state:'hidden'});assert.ok(!new URL(page.url()).searchParams.has('project'));
    if(process.env.EXPORT_PREVIEW){await page.goto('/');await page.locator('.preloader').waitFor({state:'hidden'});await page.waitForTimeout(1000);await page.screenshot({path:`/tmp/developer-${engine.name()}-hero.png`});await page.locator('#work').evaluate(el=>scrollTo({top:el.offsetTop,behavior:'instant'}));await page.waitForTimeout(1200);await page.screenshot({path:`/tmp/developer-${engine.name()}-catalog.png`});}
    if(engine===webkit){await page.setViewportSize({width:320,height:568});await page.goto('/');await page.locator('.preloader').waitFor({state:'hidden'});assert.ok(await noOverflow());}
    await page.goto('/404.html');assert.ok(await page.locator('.lost h1').isVisible());assert.ok(await noOverflow());assert.deepEqual(errors,[]);
    console.log(engine.name(),'carousel, menu, filters, modal, deep reload, footer, 404 passed');
  }finally{await browser.close()}
}
