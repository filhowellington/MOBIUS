import {xpPerTask,xpPerGem} from './mascot-options.js';
import { mascot } from './mascot.js';
import { chapters } from './tutorial-chapters.js';
import { workspaceFetch } from './session.js';
import {trails,missions,xpPerMission} from './trails.js';
import {mapView,rewardView,complete,icon} from './trail-view.js';

const dialog = document.createElement('dialog');
dialog.id = 'tutorialDialog';
dialog.setAttribute('aria-labelledby','guideTitle');
const invite = document.querySelector('#tutorialInvite');
let index = 0;
let lastTrigger;
let pending = Promise.resolve();
let busyOpening = false;
let generation = 0;
let trail=trails[0], done=new Set(), mission, guideStatus='new', hasTrail=false;
let active=null,totalXP=0;
const coach=document.createElement('aside');
coach.id='practiceMobi';
coach.setAttribute('aria-label','Missão com o Mobi');
coach.hidden=true;
document.body.append(coach);
const sync=new BroadcastChannel('mobius-practice');
let compact=false, celebration, refreshing=0;

export function mountInvite(container) {
  if (container && invite) container.append(invite); else invite?.remove();
}

function showInvite(status) {
  if (!invite) return;
  const expanded = !hasTrail && status === 'new';
  const label = totalXP ? 'Trilhas · '+totalXP+' XP' : hasTrail?'Retomar trilha':'Trilhas do Mobi';
  invite.hidden = false;
  invite.dataset.compact = String(!expanded);
  invite.innerHTML = `<button type="button" class="mobiTutorial" data-tutorial-open>${label} ↗</button>${expanded ? '<button type="button" data-guide-later>Deixar para depois</button>' : ''}`;
}

async function readProgress() {
  const response = await workspaceFetch('/api/tutorial');
  if (!response.ok) throw Error('Não foi possível consultar o progresso.');
  const progress = await response.json();
  index = Math.max(0, chapters.findIndex(chapter => chapter.id === progress.chapter));
  guideStatus=progress.status;
  done=new Set((progress.completed||[]).filter(id=>Object.hasOwn(missions,id)));
  totalXP=progress.xp??done.size*xpPerMission;
  active=progress.active;
  hasTrail=!!progress.trail;
  const context=invite?progress.chapter:new URLSearchParams(location.search).get('space')==='brain'?'rede':'estudio';
  trail=trails.find(t=>t.id===progress.trail)||trails.find(t=>t.steps.includes(context))||trails[0];
  return progress.status;
}

function save(status) {
  guideStatus=status;
  const chapter = chapters[index].id;
  const current = ++generation;
  pending = pending.then(async () => {
    const res = await workspaceFetch('/api/tutorial', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Mobius': 'local' },
      body: JSON.stringify({ chapter, status })
    });
    if (!res.ok) throw Error('O progresso não foi salvo.');
  }).catch(() => {
    if (current === generation) {
      const message = 'O progresso não foi salvo. Confira a conexão com o MOBIUS e tente novamente.';
      if (dialog.open) notify(message);
      else if (invite) { invite.hidden = false; invite.textContent = message; }
    }
  });
  return pending;
}

function visual(pose, section) {
  return `<div class="guideVisual"><div class="guideBrand"><img src="/brand/mobius-logo-branco.svg" alt="MOBIUS">
    <span class="guideSection">${section}</span></div><div class="guidePortrait">${mascot(pose)}</div></div>`;
}
function render(previous = index) {
  dialog.dataset.screen='guide';
  const chapter = chapters[index];
  const last = index === chapters.length - 1;
  dialog.innerHTML = `<div class="guideSpread">
    ${visual(chapter.pose, chapter.section)}
    <div class="guideBody">
      <header class="guideNav"><button data-map>← Trilhas</button><p class="guideCount">${index+1} / ${chapters.length}</p>
        <button type="button" data-guide-later>Deixar para depois</button></header>
      <div class="guideReading" tabindex="0" aria-label="Instruções do capítulo">
        <h2 id="guideTitle" tabindex="-1">${chapter.title}</h2><p class="guideIntro">${chapter.intro}</p>
        <ol>${chapter.steps.map(([title, text]) => `<li><strong>${title}</strong><span>${text}</span></li>`).join('')}</ol>
        <a class="guidePractice" href="${chapter.link}" target="_blank" rel="noopener">${chapter.action} ↗ <small>(nova aba)</small></a>
      </div>
      <div class="guideStatus" role="status"></div><div class="guideControls">
        <nav class="guideDots" aria-label="Capítulos do tutorial">${chapters.map((item, i) =>
          `<button type="button" data-chapter="${i}" aria-label="${i+1}. ${item.title}" title="${i+1}. ${item.title}" ${i===index?'aria-current="step"':''}></button>`).join('')}</nav>
        <div class="guideTrack" role="progressbar" aria-label="Posição no tutorial" aria-valuemin="0" aria-valuemax="${chapters.length}" aria-valuenow="${index+1}" style="--progress:${(index+1)/chapters.length};--previous:${(previous+1)/chapters.length}"><i></i></div>
        <button type="button" data-guide-prev ${index === 0 ? 'disabled' : ''}>← Voltar</button>
        <button type="button" class="guidePrimary" data-guide-next>${last ? 'Concluir tutorial' : 'Próximo →'}</button>
      </div>
    </div></div>`;
}
function focusTitle() {
  dialog.querySelector('#guideTitle').focus({preventScroll:true});
  dialog.scrollTop = 0;
}
function move(next) {
  if (next === index && !dialog.querySelector('[data-guide-restart]')) return;
  const previous = index;
  index = next;
  dialog.dataset.entering = 'false';
  render(previous);
  focusTitle();
  save('active');
}
function closeGuide() {
  dialog.close();
  dialog.remove();
  const returnTo = lastTrigger?.isConnected && lastTrigger.getClientRects().length
    ? lastTrigger : invite?.querySelector('[data-tutorial-open]') || document.querySelector('[data-tutorial-open]');
  returnTo?.focus({preventScroll:true});
}
function finish() {
  showInvite('done');
  dialog.innerHTML = `<div class="guideSpread">${visual(5, 'Tutorial concluído')}
    <div class="guideBody guideEnd"><h2 id="guideTitle" tabindex="-1">Guia concluído</h2><p>Agora você pode praticar nas trilhas. Para consultar um capítulo, abra o guia e use os pontos no rodapé.</p>
    <div class="guideStatus" role="status"></div><button type="button" class="guidePrimary" data-map>Explorar trilhas</button><button type="button" data-guide-close>Voltar ao meu espaço</button><button type="button" data-guide-restart>Rever desde o início</button></div></div>`;
  focusTitle();
  save('done');
}
function notify(message){
  const status=dialog.querySelector('.guideStatus');
  if(status)status.textContent=message;
}
function showMap(focusTab=false){
  dialog.dataset.screen='map';
  dialog.dataset.trail=trail.id;
  dialog.innerHTML=mapView(trail,done,guideStatus==='active'||(guideStatus==='later'&&index>0)?'Retomar guia':'Guia completo',active,totalXP);
  if(!dialog.open)dialog.showModal();
  if(focusTab)dialog.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  else focusTitle();
  const target=dialog.querySelector('.current,.won');
  const scroller=dialog.querySelector('.pathScroll');
  if(target && target.getBoundingClientRect().bottom>scroller.getBoundingClientRect().bottom){
    scroller.scrollTop=target.getBoundingClientRect().top-scroller.getBoundingClientRect().top-scroller.clientHeight*.45;
  }
}
function postTrail(data){
  const request=pending.then(async()=>{
    const response=await workspaceFetch('/api/tutorial/trail',{
      method:'POST',headers:{'Content-Type':'application/json','X-Mobius':'local'},
      body:JSON.stringify(data)
    });
    if(!response.ok)throw Error();
    return response.json();
  });
  pending=request.catch(()=>notify('Não foi possível salvar. Confira a conexão e tente de novo.'));
  return request;
}
function rememberTrail(){
  hasTrail=true;
  showInvite(guideStatus);
  postTrail({trail:trail.id});
}
function lessonShell(pose,label,body,back='data-map',backText='Trilhas'){
  dialog.dataset.entering='false';
  dialog.innerHTML=`<div class="guideSpread">
    ${visual(pose,trail.title)}
    <div class="guideBody"><header class="guideNav"><button ${back}>← ${backText}</button>
      <span>${label}</span><button data-guide-later>Deixar para depois</button></header>${body}</div></div>`;
  focusTitle();
}
function lesson(id){
  const position=trail.steps.indexOf(id);
  if(position<0||!trail.steps.slice(0,position).every(step=>done.has(step)))return;
  mission=id;
  const goal=missions[id];
  dialog.dataset.screen='lesson';
  lessonShell(goal.pose,`Missão ${position+1}/${trail.steps.length}`,`
    <div class="guideReading" tabindex="0" aria-label="Instruções da missão">
      <h2 id="guideTitle" tabindex="-1">${goal.title}</h2>
      <ol>${goal.steps.map(text=>`<li><span>${text}</span></li>`).join('')}</ol>
      <p class="missionNote">${done.has(id)?'Você pode repetir esta missão sem ganhar XP extra.':'Vou acompanhar você e confirmar assim que a ação for registrada.'}</p>
    </div>
    <div class="guideStatus" role="status"></div>
    <div class="lessonFoot"><b>${done.has(id)?'✓ Concluída':'+'+xpPerMission+' XP'}</b>
      <button class="goMission" data-practice>${goal.action} →</button></div>`);
  rememberTrail();
}
function reward(){
  dialog.dataset.screen='reward';
  lessonShell(5,'',rewardView(trail,complete(trail,done),done));
}
function destination(id){
  const target=new URL(missions[id].href,location.href);
  if(target.pathname==='/studio.html'){
    if(location.pathname!==target.pathname)return target.href;
    const brain=new URLSearchParams(location.search).get('space')==='brain';
    if(id==='rede' && brain && !document.body.classList.contains('showNetwork'))return '';
    if(!brain && (id==='estudio'||(!location.search.includes('record=') && target.search===location.search)))return '';
    return target.href;
  }
  return location.pathname!=='/studio.html' && location.hash===target.hash?'':target.href;
}
async function startMission(button){
  const id=mission;
  button.disabled=true;
  try{
    const state=await postTrail({trail:trail.id,chapter:id});
    active=state.active;
    compact=false;
    sync.postMessage('refresh');
    drawCoach();
    if(dialog.open&&button.isConnected){
      closeGuide();
      const href=destination(id);
      if(href)location.assign(href);
    }
  }catch{button.disabled=false;}
}
function drawCoach(result){
  clearTimeout(celebration);
  const id=result?.chapter||active;
  if(!id||!missions[id]){
    coach.hidden=true;
    coach.replaceChildren();
    return;
  }
  const t=trails.find(t=>t.steps.includes(id)), goal=missions[id];
  const medal=complete(t,done);
  const next=active&&missions[active];
  const here=next&&!destination(active);
  const title=result?(result.earned?'+'+xpPerMission+' XP · +'+xpPerMission/xpPerGem+' gemas · ':'')+(medal?'Medalha '+t.medal:'Missão concluída'):goal.title;
  const body=result?(next?'A seguir, '+next.title.toLocaleLowerCase('pt-BR')+'.':'Você completou a trilha '+t.title+'.'):goal.steps.join(' ');
  coach.hidden=false;
  coach.dataset.mission=result?'':id;
  coach.dataset.compact=String(!result&&compact);
  coach.dataset.won=String(!!result);
  coach.innerHTML=`<button type="button" data-fold aria-expanded="${coach.dataset.compact==='false'}" aria-label="${compact&&!result?'Mostrar missão':'Recolher Mobi'}"><span class="coachPortrait">${mascot(result?5:goal.pose)}</span></button>
    <div class="coachText"><small>${t.title} · ${t.steps.indexOf(id)+1}/${t.steps.length}</small>
    <div role="status"><strong>${title}</strong><p>${body}</p></div>
    <div class="coachButtons">${next&&(!here||result)?`<button data-go>${result?'Próxima missão':next.action} →</button>`:''}
    <button data-tutorial-open>Trilhas</button>${!result?'<button data-pause>Pausar</button>':''}</div>
    <button data-fold class="coachClose" aria-label="Recolher Mobi">${icon('close')}</button></div>`;
  if(result)celebration=setTimeout(()=>{compact=true;drawCoach();},7000);
}
coach.addEventListener('click',async e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.matches('[data-fold]')){
    compact=coach.dataset.compact!=='true';
    drawCoach();
  }else if(btn.matches('[data-go]')&&active){
    const href=destination(active);
    compact=false;
    drawCoach();
    if(href)location.assign(href);
  }else if(btn.matches('[data-pause]')&&active){
    const owner=trails.find(t=>t.steps.includes(active));
    try{
      await postTrail({trail:owner.id,chapter:active,pause:true});
      sync.postMessage('refresh');
      await refreshCoach();
    }catch{coach.querySelector('p').textContent='Não consegui pausar. Tente de novo.';}
  }
});
async function refreshCoach(result){
  const version=++refreshing;
  const selected=trail;
  await pending;
  await readProgress();
  if(version!==refreshing)return;
  showInvite(guideStatus);
  if(dialog.open){
    trail=selected;
    if(dialog.dataset.screen==='map')showMap();
  }
  drawCoach(result);
}
let dismissReward;
window.addEventListener('mobius-tasks',({detail:{tasks,chapter}})=>{
  if(!chapter){
    sync.postMessage('refresh');
    refreshCoach().catch(()=>{});
  }
  document.getElementById('taskAward')?.remove();
  clearTimeout(dismissReward);
  const notice=document.createElement('div');
  notice.id='taskAward';
  notice.setAttribute('role','status');
  notice.innerHTML='<span aria-hidden="true">'+mascot(5)+'</span><b>+'+tasks*xpPerTask+' XP · +'+tasks*xpPerTask/xpPerGem+(tasks===1?' gema':' gemas')+'</b>';
  document.body.append(notice);
  dismissReward=setTimeout(()=>notice.remove(),3400);
});
window.addEventListener('mobius-practice',e=>{
  sync.postMessage('refresh');
  refreshCoach(e.detail).catch(()=>{});
});
window.addEventListener('mobius-hint',e=>{
  const label=coach.querySelector('p');
  if(!label||!active||coach.dataset.won==='true')return;
  const tip=e.detail||missions[active].steps.join(' ');
  if(label.textContent!==tip)label.textContent=tip;
});
sync.onmessage=()=>refreshCoach().catch(()=>{});
window.addEventListener('hashchange',()=>{if(active)drawCoach();});
window.addEventListener('pageshow',e=>{if(e.persisted)refreshCoach().catch(()=>{});});
// A native download bypasses workspaceFetch. Check completion only during an export.
document.addEventListener('click',async e=>{
  if(active!=='backup'||!e.target.closest('a[href="/api/backup"]'))return;
  const earned=!done.has('backup');
  for(let delay=300;active==='backup' && delay<12000;delay*=2){
    await new Promise(resolve=>setTimeout(resolve,delay));
    try{
      const state=await workspaceFetch('/api/tutorial');
      if(state.ok&&(await state.json()).active!=='backup'){
        sync.postMessage('refresh');
        await refreshCoach({chapter:'backup',earned});
        break;
      }
    }catch{break;}
  }
});
async function openGuide(trigger) {
  if (busyOpening || dialog.open) return;
  busyOpening = true;
  dialog.dataset.entering = 'true';
  lastTrigger = trigger;
  document.body.append(dialog);
  try {
    await pending;
    await readProgress();
    showMap();
  } catch {
    showMap();
    notify('Sem conexão com o MOBIUS. O guia está disponível, mas os desafios precisam de conexão para salvar.');
  } finally { busyOpening = false; }
}

document.addEventListener('click', event => {
  const open = event.target.closest('[data-tutorial-open]');
  if (open) { openGuide(open); return; }
  if (event.target.closest('[data-guide-later]')) {
    const reading=dialog.open && dialog.dataset.screen==='guide';
    if(reading || guideStatus==='new')save('later');
    showInvite(guideStatus);
    if (dialog.open) closeGuide();
    else invite?.querySelector('[data-tutorial-open]')?.focus({preventScroll:true});
  }
});
dialog.addEventListener('click', event => {
  const button=event.target.closest('button');
  if(!button)return;
  if(button.matches('[data-shop]')){
    closeGuide();
    if(invite)window.dispatchEvent(new Event('mobius-shop'));
    else window.open('/?loja=1#home','_blank','noopener');
    return;
  }
  if(button.matches('[data-trail]')){
    const onMap=dialog.dataset.screen==='map';
    trail=trails.find(t=>t.id===button.dataset.trail);
    showMap(onMap);
    rememberTrail();
    return;
  }
  if(button.matches('[data-map]'))return showMap();
  if(button.matches('[data-mission]'))return lesson(button.dataset.mission);
  if(button.matches('[data-practice]'))return startMission(button);
  if(button.matches('[data-buddy]')){
    const next=trail.steps.find(id=>!done.has(id));
    return next?lesson(next):reward();
  }
  if(button.matches('[data-prize]'))return reward();
  if(button.matches('[data-read-guide]')){
    if(guideStatus==='done')index=0;
    else if(guideStatus==='new'&&!invite)index=chapters.findIndex(ch=>ch.id===(trail.id==='conectar'?'rede':'estudio'));
    render();focusTitle();save('active');return;
  }
  const dot = event.target.closest('[data-chapter]');
  if (dot) {
    move(Number(dot.dataset.chapter));
    dialog.querySelector('[aria-current="step"]').focus({preventScroll:true});
  }
  if (event.target.closest('[data-guide-prev]')) move(Math.max(0,index-1));
  if (event.target.closest('[data-guide-next]')) {
    if (index === chapters.length-1) finish();
    else move(index+1);
  }
  if (event.target.closest('[data-guide-restart]')) move(0);
  if (event.target.closest('[data-guide-close]')) closeGuide();
});
dialog.addEventListener('keydown', event => {
  event.stopPropagation();
  if (!event.target.matches('[data-chapter]')) return;
  const dots = [...dialog.querySelectorAll('[data-chapter]')];
  const current = dots.indexOf(event.target);
  const target = {ArrowRight:(current+1)%dots.length,ArrowLeft:(current+dots.length-1)%dots.length,Home:0,End:dots.length-1}[event.key];
  if (target !== undefined) { event.preventDefault(); dots[target].focus(); }
});
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  const completed = !!dialog.querySelector('[data-guide-close]');
  closeGuide();
  if (!completed && dialog.dataset.screen==='guide') save('later');
});
refreshCoach().catch(()=>{});

