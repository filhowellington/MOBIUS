import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Opcional para colaboradores. O aplicativo distribuído não depende de Playwright.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.MOBIUS_PLAYWRIGHT || 'playwright');
const project = fileURLToPath(new URL('../', import.meta.url));
const app = path.resolve(process.env.MOBIUS_APP_DIR || project);
const dataDir = await mkdtemp(path.join(tmpdir(), 'mobius-browser-'));
const database = path.join(dataDir, 'ensaio.sqlite3');
const portable = path.join(app, 'runtime', 'node.exe');
const node = await access(portable).then(() => portable, () => process.execPath);
let server;
let browser;
let base;

async function start() {
  const proc = spawn(node, ['server.mjs', '--port', '0', '--data', database], {
    cwd: app, env:{...process.env, RESEND_API_KEY:'', MOBIUS_EMAIL_FROM:''}, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  server = proc;
  let output = '';
  for (const stream of [proc.stdout, proc.stderr]) stream.on('data', b => { output += b; });
  for (let i = 0; i < 100; i++) {
    if (proc.exitCode !== null) throw Error(output || 'O servidor encerrou.');
    const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (url && (await fetch(url + '/api/auth/status')).ok) return url;
    await delay(100);
  }
  throw Error('Servidor indisponível. ' + output);
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const exited = once(server, 'exit');
  server.kill();
  await exited;
}

try {
  base = await start();
  browser = await chromium.launch({
    executablePath: process.env.MOBIUS_CHROME || undefined,
    args: ['--disable-background-networking'],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 }, locale: 'pt-BR', serviceWorkers: 'block',
  });
  const external = [];
  const errors = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === base) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(16000);
  page.on('pageerror', err => errors.push(err.message));
  async function openStudio(trigger) {
    const [tab]=await Promise.all([context.waitForEvent('page'),trigger()]);
    tab.on('pageerror',err=>errors.push(err.message));
    await tab.locator('.node.root').waitFor();
    return tab;
  }
  async function saveStudio(tab) {
    await tab.locator('#save').click();
    await tab.waitForFunction(()=>document.querySelector('#state').textContent==='Salvo neste computador');
  }
  const action = (name, id) => page.locator('[data-act="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]')).first().click();
  const submit = () => page.locator('#modalForm button.primary').click();
  const go = async route => {
    await page.goto(base + '/#' + route);
    await page.locator('h1').waitFor();
  };
  const saved = async () => (await (await page.request.get(base+'/api/state')).json()).state;
  async function enter(mode){
    await page.goto(base);
    await page.locator('.glide .knob').waitFor();
    assert.equal(await page.locator('.opener .glide').count(),1);
    assert.doesNotMatch(await page.locator('main').innerText(),/Lua/);
    assert.equal(await page.locator('.exhibit,.walkthrough').count(),0);
    assert.equal(await page.locator('.features a').count(),5);
    const navLink = path => page.locator('nav a[href="' + path + '"]:visible').first();
    assert.deepEqual(await page.locator('.mast nav a').allTextContents(), ['Início','Explorar','Perguntas','Saiba mais']);
    await navLink('/saiba-mais').click();
    await page.locator('.glyphCanvas[data-ready]').waitFor();
    const playback=page.locator('.glyphPause');
    const wasPaused=await playback.getAttribute('aria-pressed');
    await playback.click();
    assert.equal(await playback.getAttribute('aria-pressed'),String(wasPaused!=='true'));
    await navLink('/explorar').click();
    assert.equal(new URL(page.url()).pathname, '/explorar');
    assert.equal(await page.locator('.toolLinks a').count(),5);
    assert.doesNotMatch(await page.locator('main').innerText(),/seminário|Bauhaus/i);
    await navLink('/perguntas').click();
    assert.equal(new URL(page.url()).pathname, '/perguntas');
    await page.locator('summary').filter({hasText:'minha própria IA'}).click();
    await navLink('/apresentacao').click();
    if(process.env.MOBIUS_LANDING_SCREENSHOT){await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:process.env.MOBIUS_LANDING_SCREENSHOT,animations:'disabled'});}
    await page.locator('.mast .cta').click();
    await page.locator('#submit:not(:disabled)').waitFor();
    const portrait=page.locator('.portraitStage mobi-pal');
    await portrait.locator('svg').waitFor();
    assert.equal(await portrait.locator('.eye').count(),2);
    assert.ok(await portrait.locator('.wave').count()>0);
    if(mode==='login'){
      for(const width of [375,1024,1440]){
        await page.setViewportSize({width,height:width===375?812:960});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(width===1440&&process.env.MOBIUS_LOGIN_SCREENSHOT)await page.screenshot({path:process.env.MOBIUS_LOGIN_SCREENSHOT,animations:'disabled'});
      }
    }
    await page.locator('#email').fill('qa@example.test');
    await page.locator('#password').fill('senha-temporaria-qa');
    await page.locator('#submit').click();
    await page.locator('#main h1').waitFor();
  }
  // A barra móvel não pode cobrir os controles da primeira tela.
  for(const [width,height] of [[320,640],[360,740],[390,844],[1440,900]]) {
    await page.setViewportSize({width,height});
    await page.goto(base + '/apresentacao');
    await page.locator('.glide .knob').waitFor();
    assert.equal(await page.locator('h1').count(),1);
    assert.equal(await page.locator('#heroTitle').innerText(),'MOBIUS');
    const movie=page.locator('#brandFilm video');
    assert.equal(await movie.getAttribute('src'),null);
    await page.locator('.watchFilm').click();
    assert.equal(await movie.getAttribute('src'),width<height?'/media/mobius-vertical.mp4':'/media/mobius.mp4');
    await page.locator('#brandFilm').evaluate(el=>el.getAnimations().forEach(a=>a.finish()));
    const frame=await movie.boundingBox();
    assert.ok(Math.abs(frame.width/frame.height-(width<height?9/16:16/9))<.002);
    assert.ok(frame.x>=-1 && frame.y>=-1 && frame.width<=width+1 && frame.height<=height+1);
    assert.ok(Math.abs(frame.x+frame.width/2-width/2)<1 && Math.abs(frame.y+frame.height/2-height/2)<1,
      'O comercial deve ficar centralizado em '+width+' × '+height);
    await page.locator('#brandFilm .filmClose').click();
    await page.locator('#brandFilm').waitFor({state:'hidden'});
    assert.ok(await page.evaluate(()=>{
      const controls=document.querySelectorAll('.opener [data-acao-principal]');
      const thumb=document.querySelector('.glide .knob').getBoundingClientRect();
      const action=controls[0].getBoundingClientRect();
      return controls.length===1 && thumb.top<innerHeight && thumb.width>=50 && Math.abs(action.left+action.width/2-document.documentElement.clientWidth/2)<2 && document.documentElement.scrollWidth<=innerWidth && [...controls].every(el=>{
        const rect=el.getBoundingClientRect();
        return rect.top>=0 && rect.bottom<=innerHeight &&
          el.contains(document.elementFromPoint(rect.left+rect.width/2,rect.bottom-4));
      });
    }), 'Ações fora da tela em '+width);
  }
  await page.goto(base+'/explorar');
  assert.equal(await page.locator('.toolLinks a[href="/index.html#tasks"]').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(base+'/apresentacao');
  const slider=page.locator('.glide');
  const track=await slider.boundingBox();
  const y=track.y+track.height/2;
  await page.mouse.move(track.x+track.height/2,y);
  await page.mouse.down();
  await page.mouse.move(track.x+track.width*.35,y,{steps:4});
  await page.mouse.up();
  assert.equal(new URL(page.url()).pathname,'/apresentacao');
  await page.mouse.move(track.x+track.height/2,y);
  await page.mouse.down();
  await page.mouse.move(track.x+track.width-12,y,{steps:8});
  await page.mouse.up();
  await page.locator('#submit:not(:disabled)').waitFor();
  assert.equal(await page.locator('#title').innerText(),'Crie sua conta');
  for (const [width,height] of [[320,640],[390,844],[1440,900]]) {
    await page.setViewportSize({width,height});
    for (const mode of ['login','setup']) {
      await page.locator('#'+mode+'Mode').click();
      assert.ok(await page.locator('#submit').evaluate(button=>{
        const rect=button.getBoundingClientRect();
        return rect.bottom<=innerHeight && button.contains(document.elementFromPoint(rect.left+rect.width/2,rect.bottom-5));
      }), 'Botão de acesso encoberto a '+width);
    }
  }
  await page.setViewportSize({width:1440,height:960});
  await enter('setup');
  await page.goto(base + "/#composicao/27");
  await page.waitForURL("**/#free");
  const canvas = page.locator(".boardinner");
  await canvas.dblclick({position:{x:62,y:270}});
  await page.locator('dialog [name=text]').fill('Uma nova conexão');
  await submit();
  await page.locator('.card').filter({hasText:'Uma nova conexão'}).waitFor();
  const beforeEdges = (await saved()).edges.length;
  await page.locator('.card').filter({hasText:'Uma nova conexão'}).locator('.nodeHandle').dragTo(page.locator('[data-card=card1]'));
  await page.waitForFunction(n=>document.querySelectorAll('.wires line[data-from]').length>n,beforeEdges);
  const linked = page.locator('.wires line[data-edge]').last();
  const bounds = await linked.boundingBox();
  const midX = bounds.x + bounds.width / 2, midY = bounds.y + bounds.height / 2;
  await page.keyboard.down('Shift');
  await page.mouse.move(midX - 28, midY);
  await page.mouse.down();
  await page.mouse.move(midX + 28, midY, {steps:6});
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await page.locator('#modalForm button.primary').click();
  await page.waitForFunction(n=>document.querySelectorAll('.wires line[data-from]').length===n,beforeEdges);
  await page.goto(base);
  await page.locator('.workspaceHero').waitFor();
  assert.equal(await page.locator('.weekHeader').innerText(), 'Esta semana');
  assert.equal(await page.locator('[data-act="pickscene"]').count(),0);
  await go('home');
  assert.equal(await page.locator('h1').innerText(), 'Central pessoal');
  const railToggle=page.locator('#sidebar .railPin');
  assert.equal(await page.evaluate(()=>{
    const root=document.documentElement,old=root.getAttribute('data-theme');
    root.dataset.theme='ambar';
    const color=getComputedStyle(root).getPropertyValue('--action').trim();
    if(old===null)root.removeAttribute('data-theme');else root.dataset.theme=old;
    return color;
  }),'#0769ed');
  const railTask=page.locator('#sidebar [data-id=tasks]');
  const shortcuts=page.locator('#sidebar button:visible');
  assert.deepEqual(await shortcuts.evaluateAll(items=>items.map(b=>b.dataset.id||b.dataset.act)),['home','brain','tasks','study','expandRail']);
  assert.ok(await shortcuts.evaluateAll(items=>items.every(b=>b.offsetWidth===b.offsetHeight)));
  assert.equal(await page.locator('#sidebar').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.ok(await railTask.evaluate(b=>b.offsetWidth===b.offsetHeight));
  await railToggle.press('Enter');
  assert.ok(await page.locator('#sidebar .focusBox').isVisible());
  await railToggle.press('Enter');
  assert.equal(await railToggle.getAttribute('aria-expanded'),'false');
  await railToggle.click();
  await page.keyboard.press('Escape');
  assert.equal(await railToggle.getAttribute('aria-expanded'),'false');
  if (process.env.MOBIUS_SCREENSHOT) await page.screenshot({animations:'disabled',path: process.env.MOBIUS_SCREENSHOT});
  const toggle = page.locator('[data-act="toggle"][data-id="t1"]');
  const initialTally = await page.locator('.weekTally b').innerText();
  await toggle.click();
  await page.waitForFunction(initial => document.querySelector('.weekTally b')?.innerText !== initial, initialTally);
  await toggle.click();
  await page.waitForFunction(initial => document.querySelector('.weekTally b')?.innerText === initial, initialTally);
  await action('editmode');
  await action('pageconfig');
  await page.locator('[name=theme]').selectOption('indigo');
  await page.getByRole('radio',{name:'Oceano'}).check();
  assert.equal(await page.locator('.draftPreview img').getAttribute('src'),'/brand/oceano.svg');
  await submit();
  await page.waitForSelector('html[data-theme=indigo]');
  const blocks = page.locator('[data-blockid]');
  const second = await blocks.nth(1).getAttribute('data-blockid');
  await action('blockup', second);
  await page.waitForFunction(id => document.querySelector('[data-blockid]')?.dataset.blockid === id, second);
  await page.reload();
  await page.waitForSelector('html[data-theme=indigo]');
  assert.equal(await blocks.first().getAttribute('data-blockid'), second);
  await page.goto(base + '/#projects');
  await page.locator('.tile').filter({hasText:'Planejamento semanal'}).click();
  await page.locator('dialog [name=title]').fill('Plano de revisão');
  assert.equal(await page.locator('[data-preview-title]').textContent(),'Plano de revisão');
  if (process.env.MOBIUS_EDITOR_SCREENSHOT) await page.screenshot({animations:'disabled',path:process.env.MOBIUS_EDITOR_SCREENSHOT});
  await page.getByRole('radio',{name:'Água'}).check();
  await submit();
  await page.locator('dialog').waitFor({state:'hidden'});
  assert.equal(await page.locator('.tile').filter({hasText:'Plano de revisão'}).locator('img').getAttribute('src'),'/brand/agua.svg');
  await railToggle.click();
  await action('newpage');
  await page.locator('dialog [name=title]').fill('Pesquisa');
  await page.getByRole('radio',{name:'Azul'}).check();
  await submit();
  await page.getByRole('heading',{level:1,name:'Pesquisa',exact:true}).waitFor();
  assert.equal(await page.locator('.heroArt').getAttribute('src'),'/brand/azul.svg');
  await go('free');
  await action('card', 'card2');
  await page.locator('[name=date]').fill('2030-06-21');
  await submit();
  await page.locator('[data-card=card2]').filter({hasText:'2030-06-21'}).waitFor();
  await page.locator('[data-card=card2]').press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('[data-card=card2]').style.left === '370px');
  await go('projects');
  await action('projectPhase','Concluído');
  assert.equal(await page.locator('.phaseTabs [aria-pressed=true]').getAttribute('data-id'),'Concluído');
  await page.locator('.phaseTabs button').first().click();
  await go('tasks');
  const initialState=await saved();
  await page.keyboard.press("Control+k");
  const command=page.locator('#find input');
  await command.fill("filtrar prazos");
  await page.locator(".commandPreview h3").getByText("Filtrar prazos").waitFor();
  await command.press("Enter");
  await page.locator(".rangeDays").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".rangeBox").waitFor({state:"detached"});
  await action("dateRange","all");
  assert.ok(await page.locator('.rangeBox:popover-open').isVisible());
  await page.locator("[data-span='7']").click();
  const firstDate=await page.locator("[data-range=start]").getAttribute("data-day");
  const endDate=await page.locator("[data-range=end]").getAttribute("data-day");
  await page.locator("[data-apply]").click();
  const inWeek=initialState.records.filter(r=>r.date>=firstDate && r.date<=endDate);
  assert.equal(await page.locator("tbody tr").count(),inWeek.length);
  await page.locator("[data-display=kanban]").click();
  assert.equal(await page.locator(".kanbanCard").count(),inWeek.length);
  await page.locator('[data-filter=group]').selectOption({label:'Tarefa'});
  assert.equal(await page.locator(".kanbanCard").count(),inWeek.filter(r=>r.group==="Tarefa").length);
  await page.locator("[data-display=table]").click();
  await page.locator("[data-act=clearRecords]").click();
  assert.deepEqual((await saved()).records,initialState.records);
  await page.locator('[data-filter=group]').selectOption({label:'Projeto'});
  assert.equal(await page.locator('tbody tr').count(),(await saved()).records.filter(r=>r.group==='Projeto').length);
  await page.locator('[data-act=clearRecords]').click();
  await page.locator('[data-display=kanban]').click();
  await page.locator('.kanbanLane').first().waitFor();
  await page.locator('[data-display=table]').click();
  const taskTab=await openStudio(()=>action('record','t1'));
  await taskTab.locator('.node.root .nodeBody').click();
  assert.equal(await taskTab.locator('[name=date]').inputValue(), '2030-06-21');
  await taskTab.locator('[name=date]').fill('2030-07-05');
  await saveStudio(taskTab);
  await taskTab.close();

  await stop();
  base = await start();
  await enter('login');
  await go('free');
  await page.locator('[data-card=card2]').filter({hasText:'2030-07-05'}).waitFor();
  assert.equal((await saved()).cards.find(x => x.id === 'card2').x, 370);
  await go('sources');
  await action('import');
  await page.locator('#uploadFile').setInputFiles({
    name:'campo.txt', mimeType:'text/plain', buffer:Buffer.from('A nervura central é azulada.'),
  });
  await submit();
  await page.locator('dialog').getByText('Linha 1', {exact:false}).first().waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('.commandPreview h3').textContent(),'Criar página');
  await page.locator('#find input').fill('azulada');
  await page.locator('#find input').press('Enter');
  await page.locator('#results .result').first().click();
  await page.locator('dialog').getByText('A nervura central é azulada.', {exact:false}).first().waitFor();
  await page.keyboard.press('Escape');
  await go('home');
  const tab=await openStudio(()=>page.locator('.topNew').click());
  await tab.locator('[name=title]').fill('Revisar a apresentação');
  await tab.locator('[name=projectId]').selectOption('p1');
  await tab.locator('[name=v_subject]').selectOption('Pessoal');
  await tab.locator('[data-command=close]').click();
  await tab.locator('.node.text .nodeBody').click();
  await tab.locator('textarea').fill('Registro de decisões paralelas.');
  await tab.locator('[data-command=close]').click();
  await tab.locator('[data-menu=insert]').click();
  await tab.locator('[data-command=files]').click();
  await tab.locator('[data-command=upload]').click();
  await tab.locator('#upload').setInputFiles({name:'pauta.txt',mimeType:'text/plain',buffer:Buffer.from('Catálogo de espécies locais')});
  await tab.locator('.node.file').waitFor();
  await tab.locator('[data-command=close]').click();
  const note=tab.locator('.node.text');
  await note.locator('.outPort').dragTo(tab.locator('.node.file header'));
  assert.equal(await tab.locator('#wires [data-edge]').count(),3);
  const fileBox=await tab.locator('.node.file header').boundingBox();
  await tab.mouse.move(fileBox.x+20,fileBox.y+10);
  await tab.mouse.down();await tab.mouse.move(fileBox.x+74,fileBox.y+140,{steps:8});await tab.mouse.up();
  await tab.locator('[data-tool=in]').click();
  await tab.locator('[data-tool=fit]').click();
  await saveStudio(tab);
  const rid=new URL(tab.url()).searchParams.get('record');
  const canvasState=(await saved()).records.find(r=>r.id===rid).canvas;
  await tab.reload(); await tab.locator('.node.file').waitFor();
  assert.equal(await tab.locator('#wires [data-edge]').count(),3);
  assert.equal(await tab.locator('.node.file').evaluate(el=>parseInt(el.style.top)),canvasState.nodes.find(n=>n.type==='file').y);
  if(process.env.MOBIUS_STUDIO_SCREENSHOT) await tab.screenshot({animations:'disabled',path:process.env.MOBIUS_STUDIO_SCREENSHOT});
  for(const width of [1024,375]){
    await tab.setViewportSize({width,height:width===375?812:768});
    assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.MOBIUS_QA_SHOTS) await tab.screenshot({animations:'disabled',path:path.join(process.env.MOBIUS_QA_SHOTS,'studio-'+width+'.png')});
  }
  await tab.close();
  await go('brain');
  await page.getByRole('button',{name:'Blocos',exact:true}).click();
  await page.locator('.node.root').waitFor();
  async function explore(title) {
    await page.getByRole('button',{name:new RegExp('^'+title)}).first().click();
    await page.getByRole('link',{name:'Explorar vínculos'}).click();
    await page.locator('.node.root').waitFor();
  }
  await explore('Pessoal');
  await explore('Plano de revisão');
  await explore('Revisar a apresentação');
  await page.getByText('pauta.txt',{exact:true}).waitFor();
  await page.locator('.node.reference .nodeBody').filter({hasText:'Registro de decisões paralelas.'}).click();
  const reopened=await openStudio(()=>page.getByRole('link',{name:'Editar nota'}).click());
  assert.equal(await reopened.locator('[name=text]').inputValue(),'Registro de decisões paralelas.');
  await reopened.close();
  await page.goto(base+'/studio.html?space=brain');
  await page.locator('.node.root').waitFor();
  const rootMap=page.locator('.node.root');
  const previousX=await rootMap.evaluate(el=>parseInt(el.style.left));
  await rootMap.press('ArrowRight');
  await page.locator('[data-menu=insert]').click();
  await page.locator('[data-command=text]').click();
  await page.locator('#inspector textarea').fill('Revisar as conexões na sexta-feira');
  await page.locator('[data-command=close]').click();
  await page.locator('.node.root .outPort').dragTo(page.locator('.node.text header'));
  await saveStudio(page);
  const savedMap=(await saved()).knowledgeLayouts.find(l=>l.scope==='');
  assert.equal(savedMap.links.length,1);
  await page.reload();await page.locator('.node.text').waitFor();
  assert.equal(await rootMap.evaluate(el=>parseInt(el.style.left)),previousX+12);
  assert.match(await page.locator('.node.text').innerText(),/sexta-feira/);
  for(const width of [1024,375]) {
    await page.setViewportSize({width,height:width===375?812:768});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.MOBIUS_QA_SHOTS) await page.screenshot({animations:'disabled',path:path.join(process.env.MOBIUS_QA_SHOTS,'brain-'+width+'.png')});
  }
  await page.setViewportSize({width:1440,height:960});
  if(process.env.MOBIUS_BRAIN_SCREENSHOT) await page.screenshot({animations:'disabled',path:process.env.MOBIUS_BRAIN_SCREENSHOT});
  await page.getByRole('button',{name:'Rede',exact:true}).click();
  await page.locator('.networkView .netPoint').first().waitFor();
  assert.ok(await page.locator('.networkLines line').count()>4);
  const satellite=page.locator('.netPoint.level1').first();
  const initial=await satellite.getAttribute('transform');
  await page.getByRole('button',{name:'Girar para a direita'}).click();
  assert.notEqual(await satellite.getAttribute('transform'),initial);
  if(process.env.MOBIUS_NETWORK_SCREENSHOT)await page.screenshot({animations:'disabled',path:process.env.MOBIUS_NETWORK_SCREENSHOT});
  for(const width of [375,1024,1440]){
    await page.setViewportSize({width,height:width===375?812:960});
    await page.getByRole('button',{name:'Ampliar rede'}).click();
    assert.equal(await page.getByRole('button',{name:'Enquadrar rede'}).textContent(),'130%');
    await page.getByRole('button',{name:'Enquadrar rede'}).click();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.locator('.netPoint.level1').first().click();
  await page.getByRole('button',{name:'Abrir no editor'}).click();
  assert.ok(await page.locator('#inspector').isVisible());
  await page.getByRole('button',{name:'Fechar propriedades'}).click();
  const search=await page.request.post(base+'/api/search',{headers:{'X-Mobius':'local'},data:{q:'paralelas'}});
  assert.ok((await search.json()).some(hit=>hit.owner===canvasState.nodes.find(n=>n.type==='text').id));
  await go('home');
  await page.locator('.mobiWelcome #tutorialInvite [data-tutorial-open]').waitFor();
  assert.equal(await page.locator('#tutorialInvite').evaluate(el=>getComputedStyle(el).position),'static');
  await go('agenda');
  await page.locator('.calJump').click();
  const monthWheel=page.locator('.dateReel').first();
  await monthWheel.press('Home');
  await monthWheel.press('ArrowDown');
  await monthWheel.press('Enter');
  await page.locator('.calJump').filter({hasText:/fevereiro/i}).waitFor();
  await go('study');
  await action('studysettings');
  await page.locator('.studySlider[data-field=work]').press('End');
  assert.equal(await page.locator('[name=work]').inputValue(),'180');
  await page.locator('.methodChoices label').filter({hasText:'Revisão ativa'}).click();
  await page.locator('.poseChoices label[title="Guia"]').click();
  await submit();
  await page.getByRole('heading',{name:'Revisão ativa'}).waitFor();
  assert.equal(await page.locator('.dial strong').textContent(),'15:00');
  await page.locator('.studyTransport [data-act=focustoggle]').click();
  await page.locator('.studyTransport').getByRole('button',{name:'Pausar'}).click();
  await action('studysettings');
  const studyForm=page.locator('#modalForm');
  await studyForm.locator('[name=work]').fill('45');
  await studyForm.locator('[data-use-rest]').click();
  assert.equal(await studyForm.locator('[name=pause]').inputValue(),'9');
  await studyForm.locator('[name=remember]').check();
  await submit();
  await page.getByText('Pausa de 9 min · Meu padrão').waitFor();
  await action('studysettings');
  await studyForm.locator('[data-skip-rest]').click();
  await submit();
  await page.getByText('Sem pausa · Só neste ciclo').waitFor();
  await action('dateRange','sessions');
  await page.locator('[data-span=month]').click();
  await page.locator('[data-apply]').click();
  await page.locator('.sessionRows').getByText(/Período selecionado/).waitFor();
  await page.reload();
  await page.getByText('Sem pausa · Só neste ciclo').waitFor();
  assert.equal((await saved()).studyProfile.pause,9);
  if(await railToggle.getAttribute('aria-expanded')==='false') await railToggle.click();
  assert.ok(await page.locator('#sidebar [data-act=focusmode][data-id=break]').isDisabled());
  await go('agent');
  await page.reload();
  await page.locator('.deskPortrait .mobiFrame[data-arrive=true]').waitFor();
  // UI contract. The provider transport and credential verification are exercised in provider.test.mjs.
  await page.route('**/api/provider',async route=>{
    const data=route.request().postDataJSON();
    await route.fulfill({json:data.disconnect?{ready:false,label:'IA desconectada'}:{ready:true,provider:data.provider,model:data.model,label:data.provider+' · '+data.model}});
  });
  await action('provider');
  await page.locator('dialog [name=model]').fill('teste/modelo');
  await page.locator('dialog [name=key]').fill('apenas-para-teste');
  await submit();
  await page.locator('#conversation').waitFor();
  let allowReply;
  const waiting=new Promise(resolve=>{allowReply=resolve;});
  await page.route('**/api/ask',async route=>{
    if(route.request().postDataJSON().mode!=='chat')return route.continue();
    await waiting;
    await route.fulfill({json:{text:'Vamos revisar as anotações.'}});
  });
  await page.locator('#message').fill('Como posso revisar?');
  await page.locator('#conversation button').click();
  await page.locator('.deskPortrait[data-thinking=true]').waitFor();
  allowReply();
  await page.getByText('Vamos revisar as anotações.').waitFor();
  // The board may receive the answer, but changes require the card editor.
  await page.evaluate(()=>{location.hash="free"});
  const savedBefore=(await saved()).cards;
  await page.locator('#boardPrompt').fill('Como posso revisar?');
  await page.locator('#boardPrompt').press('Enter');
  await action('boardReply');
  assert.equal(await page.locator('#modalForm textarea').inputValue(),'Vamos revisar as anotações.');
  await page.keyboard.press("Escape");
  assert.deepEqual((await saved()).cards,savedBefore);
  await page.keyboard.press("Control+k");
  await command.fill("assistente de ia");
  await command.press("Enter");
  await page.locator('#conversation').waitFor();
  await action('disconnect');
  await page.locator('#conversation').waitFor({state:'detached'});
  await action('assistanttab','sources');
  await page.locator('#ask').waitFor();
  await action('assistanttab','plan');
  await action('plan','page');
  await page.locator('dialog [name=title]').fill('Folhas de campo');
  await submit();
  await action('approve');
  if(await railToggle.getAttribute('aria-expanded')==='false') await railToggle.click();
  await page.locator('#sidebar').getByText('Folhas de campo', {exact:true}).waitFor();
  for (const width of [1024, 375, 812]) {
    await page.setViewportSize({width, height: width === 812 ? 375 : 810});
    for (const route of ['home','study','studies','weekly','projects','brain','tasks','agenda','free','sources','agent','settings']) {
      await go(route);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ' @ ' + width);
    }
  }
  await page.setViewportSize({width:375,height:812});
  await page.emulateMedia({reducedMotion:'reduce'});
  await go('home');
  if (process.env.MOBIUS_MOBILE_SCREENSHOT) await page.screenshot({animations:'disabled',path:process.env.MOBIUS_MOBILE_SCREENSHOT});
  const mobile=await openStudio(()=>page.locator('.topNew').click());
  await mobile.setViewportSize({width:375,height:812});
  await mobile.locator('[name=title]').fill('Pessoal '.repeat(50));
  await saveStudio(mobile);
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await mobile.close();
  await go('settings');
  await action('mailsettings');
  await page.locator('[name=goals]').check();
  await submit();
  await action('mailsettings');
  assert.equal(await page.locator('[name=goals]').isChecked(),true);
  await page.locator('#dialog [data-act=close]').first().click();
  await action('reset','blank');
  await submit();
  await page.waitForFunction(()=>location.hash === '#home');
  assert.equal((await saved()).records.length,0);
  await page.locator('.weekTally b').waitFor();
  assert.match(await page.locator('.weekTally b').innerText(),/0\s*\/\s*0/);
  await page.goto(base+'/#composicoes');
  await page.waitForURL('**/#home');
  await go('settings');await action('logout');
  await page.locator('.mast .cta').waitFor();
  assert.equal((await page.request.get(base+'/api/backup')).status(),401);
  await page.locator('.opener').getByRole('link',{name:'Criar conta'}).click();
  await page.waitForFunction(()=>document.querySelector('#setupMode')?.getAttribute('aria-pressed')==='true');
  await page.locator('#loginMode').click();
  await page.locator('#email').fill('segunda+qa@example.test');
  await page.locator('#password').fill('senha-temporaria-qa');
  await page.locator('#submit').click();
  await page.locator('#error').filter({hasText:'Criar conta'}).waitFor();
  await page.locator('#setupMode').click();
  assert.equal(await page.locator('#email').inputValue(),'segunda+qa@example.test');
  await page.locator('#password').fill('senha-da-segunda-qa');
  await page.locator('#submit').click();
  await page.locator('#main h1').waitFor();
  assert.equal((await saved()).records.length,0);
  await go('settings');await action('logout');
  await page.locator('.mast .cta').waitFor();
  await enter('login');
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log('Chrome ' + browser.version() + ' · 12 rotas, 4 dimensões, estúdio em outra aba, arraste, vínculos, importação e hierarquia por assunto, capas e prévias de criação e edição, tema e ordem persistentes, edição de tarefa nas duas vistas após reinício, anexo, busca e aprovação. Zero pedidos externos.');
} finally {
  try { await browser?.close(); } finally { await stop(); }
}
