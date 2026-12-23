const root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
const mode=document.createElement('button');
mode.className='contrastSwitch';
mode.type='button';
mode.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg>';
const nav=document.querySelector('.mast,.access .entry footer,#workspace footer');
nav?.append(mode);
function scheme(light){
  root.dataset.light=String(light);
  mode.title=light?'Usar tema escuro':'Usar tema claro';
  mode.setAttribute('aria-label',mode.title);
  document.querySelector('meta[name="theme-color"]').content=light?'#fafafa':'#09090b';
}
try{scheme(localStorage.getItem('mobius:light')==='true')}catch{scheme(false)}
mode.onclick=()=>{
  scheme(root.dataset.light!=='true');
  try{localStorage.setItem('mobius:light',root.dataset.light)}catch{}
};
const glide=document.querySelector('.glide');
if(glide){
  let drag, suppress=false, opening=false,previous;
  const track=glide.firstElementChild,knob=track.querySelector('.knob');
  const move=x=>{
    const {limit}=drag;
    const pos=Math.max(0,Math.min(limit,x-drag.start));
    drag.fraction=pos/Math.max(1,limit);
    const stretch=Math.min(.21,Math.abs(pos-(previous??pos))*.006);
    previous=pos;
    knob.style.setProperty('--stretch',1+stretch);
    track.style.setProperty('--pos',pos+'px');
    track.style.setProperty('--fade',1-drag.fraction);
  };
  glide.onpointerdown=e=>{
    if(e.button!==0||opening||!e.isPrimary)return;
    suppress=false;
    drag={limit:track.clientWidth-knob.offsetWidth-8,start:e.clientX,id:e.pointerId,fraction:0};
    glide.setPointerCapture(e.pointerId);
    track.classList.add('moving');
  };
  glide.onpointermove=e=>{if(drag?.id===e.pointerId)move(e.clientX)};
  function open(){
    if(opening)return;
    opening=true;
    track.classList.add('opening');
    track.querySelector('.glideHint').textContent='Abrindo…';
    setTimeout(()=>location.assign(glide.href),reduced.matches?0:290);
  }
  function end(e){
    if(drag?.id!==e.pointerId)return;
    const {fraction,start}=drag;
    drag=null;
    previous=null;
    knob.style.removeProperty('--stretch');
    track.classList.remove('moving');
    track.style.removeProperty('--pos');
    track.style.removeProperty('--fade');
    suppress=Math.abs(e.clientX-start)>6;
    if(e.type==='pointerup'&&fraction>.78)open();
  }
  glide.onpointerup=glide.onpointercancel=glide.onlostpointercapture=end;
  glide.ondragstart=()=>false;
  glide.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    if(!suppress||e.detail===0)open();
    suppress=false;
  };
  addEventListener('pageshow',()=>{
    opening=suppress=false;
    track.classList.remove('opening');
    track.querySelector('.glideHint').textContent='Deslize para começar';
  });
}
