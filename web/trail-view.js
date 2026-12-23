import {mascot} from './mascot.js';
import {trails,missions,xpPerMission} from './trails.js';

const icons={
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  nodes:'<circle cx="6" cy="7" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="14" cy="18" r="3"/><path d="m9 7 6-1M8 9l4 6m5-6-2 6"/>',
  spark:'<path d="M10 4c1 6 2 7 8 9-6 1-7 3-8 9-1-6-3-8-8-9 5-2 7-3 8-9ZM19 2v6m-3-3h6"/>',
  home:'<path d="M3 10 12 3l9 7v10H3Zm7 10v-6h4v6"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 7v4l3 2M18 7l2-2"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18m-11 0v12"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  edit:'<path d="m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Zm10-10 4 4"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  save:'<path d="M4 16v4h16v-4m-8-13v12m-5-5 5 5 5-5"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="3.5"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  star:'<path fill="currentColor" d="m12 2 3 6.4 7 .9-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-.9Z"/>',
  trophy:'<path d="M6 3h12v6a6 6 0 0 1-12 0Zm0 2H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>'
};
export const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;

function treasure(unlocked){
  return `<svg class="loot" viewBox="0 0 92 84" aria-hidden="true">
    <ellipse cx="46" cy="78" rx="37" ry="5" fill="#000" opacity=".15"/>
    <rect x="9" y="33" width="74" height="44" rx="7" fill="#b7630b"/>
    <rect x="13" y="35" width="66" height="33" rx="4" fill="#f8a51b"/>
    <path d="M18 42h56v18H18z" fill="#d97711"/>
    <path d="M14 38v32m64-32v32" stroke="#ffd144" stroke-width="9"/>
    <rect x="10" y="67" width="72" height="6" rx="3" fill="#ffbe21"/>
    ${unlocked?'<rect x="8" y="11" width="76" height="25" rx="8" fill="#7e3e12" stroke="#ffc122" stroke-width="6"/><path fill="#fff2a6" d="M10 37 0 4l29 18L39 0l14 20L74 1l-4 24 22-8-9 21Z"/><ellipse cx="46" cy="36" rx="40" ry="6" fill="#fff7b6"/>':
    '<rect x="6" y="14" width="80" height="30" rx="11" fill="#cc720f"/><rect x="6" y="11" width="80" height="27" rx="11" fill="#ffb71b"/><path d="M16 37V17q0-6 5-6m55 26V17q0-6-5-6" stroke="#ffe060" stroke-width="10" fill="none"/><path d="M29 16h33" stroke="#ffe884" stroke-width="4" stroke-linecap="round"/>'}
    <rect x="4" y="35" width="84" height="8" rx="3" fill="#ffdb46"/>
    <rect x="34" y="34" width="24" height="22" rx="5" fill="#b86611"/><rect x="34" y="31" width="24" height="22" rx="5" fill="#ffe35a"/>
    ${unlocked?'<path d="m40 42 4 4 8-9" stroke="#854308" stroke-width="3" fill="none"/>':'<path fill="#7f4014" d="M44 43a4 4 0 1 1 4 0l1 5h-6Z"/>'}
  </svg>`;
}
export const complete=(trail,done)=>trail.steps.every(id=>done.has(id));
export const count=(trail,done)=>trail.steps.filter(id=>done.has(id)).length;
export function mapView(trail,done,guideLabel,active,xp=done.size*xpPerMission){
  const n=count(trail,done), size=trail.steps.length, won=n===size;
  const badges=trails.filter(t=>complete(t,done)).length;
  const positions=size===3?[41,54,49,35]:[41,54,49,35,44];
  const line=positions.map((x,i)=>i===0?'M'+x+' 50':'C'+positions[i-1]+' '+(i*100)+' '+x+' '+(i*100)+' '+x+' '+(i*100+50)).join(' ');
  const steps=trail.steps.map((id,i)=>{
    const mission=missions[id],passed=done.has(id),locked=i>n;
    const state=passed?'Concluída':locked?'Bloqueada':active===id?'Retomar':'Começar';
    return `<button class="waypoint ${passed?'passed':locked?'locked':'current'}" style="--x:${positions[i]}%;--i:${i}"
      data-mission="${id}" ${locked?'disabled':passed?'':'aria-current="step"'} aria-label="${i+1}. ${mission.name}. ${passed?'Rever missão':state}">
      <span class="coin">${icon(passed?'check':mission.icon)}</span>
      <span class="wayLabel"><b>${mission.name}</b><small>${locked?icon('lock'):''}${state}${locked||passed?'':' →'}</small></span>
    </button>`;
  }).join('');
  return `<div class="journey">
    <header class="pathHead">
      <h2 id="guideTitle" tabindex="-1">Trilhas do Mobi</h2>
      <div class="pathStats"><span title="Pontos de experiência">${icon('star')}${xp} XP</span><span aria-label="${badges} de ${trails.length} medalhas" title="Medalhas">${icon('trophy')}${badges}/${trails.length}</span></div>
      <button data-shop aria-label="Loja do Mobi" title="Loja do Mobi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16l1 14H3zM8 10V6a4 4 0 1 1 8 0v4"/></svg></button>
      <button class="pathClose" data-guide-later title="Deixar para depois" aria-label="Deixar para depois">${icon('close')}</button>
    </header>
    <aside class="pathMenu">
      <div class="pathHint">Escolha uma trilha</div>
      <nav aria-label="Trilhas do tutorial">${trails.map(t=>`<button data-trail="${t.id}" aria-pressed="${t===trail}" aria-label="${t.title}, ${count(t,done)} de ${t.steps.length} missões">
        ${icon(complete(t,done)?'check':t.icon)}<b>${t.title}</b><span>${t.short}</span><small>${count(t,done)}/${t.steps.length}</small></button>`).join('')}</nav>
      <button class="readGuide" data-read-guide>${icon('book')}${guideLabel}</button>
    </aside>
    <div class="pathScroll" tabindex="0" aria-label="Missões de ${trail.title}">
      <div class="pathBanner">
        <div><small>TRILHA ${trails.indexOf(trail)+1} DE ${trails.length} · ${n}/${size} MISSÕES</small>
        <h3>${trail.goal}</h3>
        <div class="pathMeter" aria-hidden="true"><i style="width:${n/size*100}%"></i></div></div>
        ${icon(trail.icon)}
      </div>
      <div class="journeyPath" style="--rows:${size+1}">
        <svg class="routeLine" aria-hidden="true" viewBox="0 0 100 ${100*(size+1)}" preserveAspectRatio="none">
          <path d="${line}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" stroke-dasharray="3 9" stroke-linecap="round"/>
        </svg>
        <button type="button" class="pathBuddy" style="--step:${Math.min(n,size-1)}" data-buddy aria-label="${won?'Mobi · Ver medalha':'Mobi · '+missions[trail.steps[n]].title}">${mascot(won?5:trail.pose)}${icon('spark')}</button>
        ${steps}
        <button class="waypoint prize ${won?'won':''}" data-prize style="--x:${positions[size]}%;--i:${size}" aria-label="Medalha ${trail.medal}. ${won?'Ver conquista':'Como desbloquear'}">
          ${treasure(won)}
          <span class="wayLabel"><b>${trail.medal}</b><small>${won?'Ver medalha →':'Medalha da trilha'}</small></span>
        </button>
      </div>
      <div class="guideStatus" role="status"></div>
    </div>
  </div>`;
}

export function rewardView(trail,won,done){
  const next=trails.find(t=>!complete(t,done));
  const headline=won?trail.medal:'Medalha '+trail.medal;
  const message=won?'Você concluiu todas as missões desta trilha.':'Complete as '+trail.steps.length+' missões desta trilha para ganhar a medalha.';
  return `<div class="reward">
    <div class="badgeArt ${won?'medalArt':''}">${won?icon(trail.icon):treasure(false)}</div>
    <strong>${won?'MEDALHA CONQUISTADA':trail.title.toUpperCase()}</strong>
    <h2 id="guideTitle" tabindex="-1">${headline}</h2>
    <p>${message}</p>
    ${!next?'<b>Você completou as quatro trilhas!</b>':''}
    <div class="rewardActions">
      <button class="goMission" data-map>${won?'Ver trilhas':'Continuar na trilha'} →</button>
      ${won&&next?`<button data-trail="${next.id}">Ir para ${next.title} →</button>`:''}
    </div></div>`;
}
