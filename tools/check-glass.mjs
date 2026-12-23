// Run with the same optional Playwright / Chrome installation as check-browser.mjs.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createServer} from '../server.mjs';
import {Store} from '../server/storage.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.MOBIUS_PLAYWRIGHT||'playwright');
const db=new Store(':memory:',false);
const server=createServer(db).listen(0,'127.0.0.1');
await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.MOBIUS_CHROME||undefined,args:['--disable-background-networking']});
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const effects=[];
  page.on('request',request=>{
    if(/\/(liquid-engine|liquid-dom-snapshot|glass-sweep|glass-gather)\.js/.test(request.url()))effects.push(request.url());
  });
  async function checkSurfaces(){
    const problems=await page.evaluate(()=>{
      const issues=[];
      if(document.querySelector('.optic'))issues.push('optical canvas');
      for(const el of document.querySelectorAll('*')){
        if(!el.getClientRects().length)continue;
        const style=getComputedStyle(el);
        if(style.backdropFilter && style.backdropFilter!=='none')issues.push(el.className);
        if(!el.matches('[data-glass=group]'))continue;
        const selected=el.querySelector(':scope > [aria-pressed=true],:scope > [aria-current=page]');
        if(!selected)continue;
        const marker=getComputedStyle(el,'::before');
        const probe=document.createElement('span');
        probe.style.backgroundColor=style.getPropertyValue('--indicator');
        if(marker.display==='none'||marker.backgroundColor!==probe.style.backgroundColor)issues.push(el.className+' marker');
      }
      return issues;
    });
    assert.deepEqual(problems,[]);
    assert.deepEqual(effects,[]);
  }
  const touch=await page.context().newCDPSession(page);
  async function swipe(selector,from,to){
    const control=page.locator(selector).first();
    await control.waitFor();
    await control.scrollIntoViewIfNeeded();
    const r=await control.boundingBox();
    const point=f=>({x:r.x+r.width*f,y:r.y+r.height*.5});
    const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[point(from)]);
    // End the drag at rest. Releasing at full speed starts a native fling
    // in Chrome, which consumes the next tap to stop scrolling.
    for(let i=1;i<=8;i++){
      await send('touchMove',[point(from+(to-from)*(1-(1-i/8)**3))]);
    }
    await page.waitForTimeout(110);
    await send('touchEnd',[]);
  }
  const visible=selector=>page.locator(selector).first().waitFor();
  async function settled(selector){
    await page.waitForFunction(selector=>{
      const track=document.querySelector(selector);
      const selected=track?.querySelector(':scope > [aria-pressed=true],:scope > [aria-current=page]');
      if(!selected || !selected.offsetWidth)return false;
      return ['Left','Top','Width','Height'].every((prop,i)=>
        Math.abs(selected['offset'+prop]-parseFloat(track.style.getPropertyValue('--tab-'+'xywh'[i])))<1);
    },selector,{timeout:4000});
  }
  await page.goto(base+'/apresentacao');
  await checkSurfaces();
  await swipe('.glide',.13,.4);
  assert.equal(await page.locator('.glideTrack.opening').count(),0);
  await swipe('.glide',.13,.94);
  await visible('#submit:enabled');
  await checkSurfaces();
  await swipe('.accessModes',.8,.13);
  await visible('#loginMode[aria-pressed=true]');
  await page.locator('#loginMode').press('ArrowRight');
  await visible('#setupMode[aria-pressed=true]');
  await page.fill('#email','gestos@example.test');
  await page.fill('#password','estudo-temporario');
  await page.locator('#submit').tap();
  await visible('#main[data-view=home]');
  await swipe('.homeSections',.14,.82);
  await visible('.homeSections [data-id=week][aria-pressed=true]');
  await settled('.homeSections');
  await swipe('.appDock',.11,.4);
  await visible('#main[data-view=tasks]');
  await swipe('.viewOptions',.24,.74);
  await visible('.kanbanLane');
  await settled('.viewOptions');
  await settled('.appDock');
  await checkSurfaces();
  await page.setViewportSize({width:320,height:700});
  await settled('.viewOptions');
  await page.locator('.appDock a[href="#agenda"]').tap();
  await visible('.calendarNav');
  const dates=page.locator('.calPanel .filterbar');
  await dates.evaluate(el=>Promise.allSettled(el.closest('.calPanel').getAnimations().map(a=>a.finished)));
  assert.ok(await dates.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await dates.locator('[data-act=calperiod]').tap();
  await page.waitForFunction(()=>document.querySelectorAll('.calPanel .day').length===7,null,{timeout:4000});
  assert.ok(await dates.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.goto(base+'/studio.html?space=brain');
  await visible('.node.root');
  await swipe('.mapModes',.18,.78);
  await visible('.networkView');
  await settled('.mapModes');
  await checkSurfaces();
  assert.ok(await page.locator('.netPoint text').evaluateAll(labels=>labels.length>0&&labels.every(label=>{
    const r=label.getBoundingClientRect();
    return r.left>=0 && r.right<=innerWidth;
  })));
  await page.setViewportSize({width:390,height:844});
  await page.locator('.mapModes button').last().press('ArrowLeft');
  await visible('.node.root');
  await page.goto(base+'/apresentacao');
  await page.setViewportSize({width:1440,height:900});
  await settled('.mast nav');
  await checkSurfaces();
  await page.locator('.contrastSwitch').tap();
  await page.waitForFunction(()=>document.documentElement.matches('[data-light=true]'));
  await checkSurfaces();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await settled('.publicDock');
  await swipe('.publicDock',.14,.62);
  await page.waitForURL(base+'/perguntas');
  await page.locator('summary').nth(1).tap();
  assert.equal(await page.locator('details').nth(1).getAttribute('open'),'');
  assert.deepEqual(errors,[]);
  console.log('Superfícies sólidas, gestos, teclado, tema e movimento reduzido conferidos no Chrome.');
}finally{
  await browser?.close();
  server.close();
  db.close();
}
