const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const tiles='.tile,.mapEntry,.weekSummary,.settingsGroup,.studyLedger>section,.mobiWelcome,.studyStage,.deskPortrait,.agendaList,.readingCard,.analyticsPanel,.kanbanCard,.boardCompanion,.calPanel,.homeAgenda';
function reveal(items){
  if(reduced.matches)return;
  const visible=[];
  for(const el of items){
    if(visible.length===5)break;
    if(visible.some(parent=>parent.contains(el)))continue;
    const rect=el.getBoundingClientRect();
    if(!rect.width||rect.top>innerHeight||rect.bottom<0)continue;
    visible.push(el);
  }
  visible.forEach((el,index)=>{
    el.animate([{opacity:.38,translate:'0 10px'},{opacity:1,translate:'0 0'}],
      {duration:240,delay:24*index,fill:'backwards',easing:'cubic-bezier(.18,.8,.24,1)'});
  });
}
document.addEventListener('mobius:navigate',()=>{
  reveal(document.querySelectorAll('#main :is(.pageHead,.homeTitle,.panel,.quick,.metricStrip,'+tiles+')'));
});
reveal(document.querySelectorAll('.headline>* , .entryBody, .exploreTools h1, .toolLinks a, .aboutIntro, .questions>div'));
const traceObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue;
    traceObserver.unobserve(target);
    if(reduced.matches)continue;
    const length=target.getTotalLength();
    target.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration:650,easing:'ease-out'});
  }
});
function observeChart(){for(const p of document.querySelectorAll('.trend path.series,.branchesMini>path:first-child'))traceObserver.observe(p);}
document.addEventListener('mobius:navigate',()=>{traceObserver.disconnect();observeChart();});
observeChart();


const groups='.mast nav,.lensDock,.ribbonModes,.accessModes,.identityIndex,.viewOptions,.mapModes,.deskTabs,.homeSections,.sourceTabs,.focusModes,.analyticsHead>div';
const singles='.signOut,.mast>.cta,.heroActions .cta,.aboutIntro .cta,.glyphPause,.glassControl,.topNew,.studioMenu button,.dock button,.studioSave button,.viewOptions button,.focusLink,.footPill,.guideBubble,.guideControls > button,.guideEnd button';
const surfaces=[
  '.topSearch','.railPin','#sidebar>.railButton','.closeNav','#top [data-act=menu]',
  '.studioMenu','.networkZoom','.dock','.guideStudio','.studioSave #save',
  '.networkOrbit button','.networkView aside>.glassControl','.glyphPause','.glideTrack',
  '#submit','.primary','.contrastSwitch','.watchFilm','.focusToggle',
  '.sectionHead .end>.btn','.settingsGroup .btn','.studyTransport .btn','.pageHead .btn',
  '.homeTitle .btn','.homeTitle .iconbtn','.guideLaunch','.timeShortcut','.floatBar>a','.methodChoices span',
  '.heroActions button','.editorbar .btn','.sectionHead .iconbtn','.galleryHead .iconbtn',
  '.stageTop .btn','.studyTransport .iconbtn','.libraryFilters>.btn','.deskBody .btn',
  '.agendaList .btn','.filterbar button','.calendarNav','.boardZoom','.restAdvice .btn',
  '.signOut','.mast>.cta','.aboutIntro .cta','.topNew','.footPill','.guideControls>button',
  '.guideEnd button','.focusLink'
].join(',');
const glassControls=groups+','+singles;
const lenses=groups+','+surfaces;
const selector=glassControls+','+surfaces;
const watched=new Set();
const resize=new ResizeObserver(entries=>{
  const changed=new Set();
  for(const {target} of entries){
    const group=target.closest('[data-glass="group"]');
    if(group?.isConnected)changed.add(group);
  }
  for(const group of changed)selectLens(group);
});
const tracks=new WeakMap();
// A route or filter can rebuild the group between a press and its next paint.
const lastSelection=new Map();
function groupKey(group){
  return [group.classList[0],group.getAttribute('aria-label'),group.querySelector('[data-display]')?.dataset.id].join(':');
}
function moveLens(group,target){
  const current=tracks.get(group);
  if(current && target.every((n,i)=>current.values[i]===n))return;
  const last=current || lastSelection.get(groupKey(group));
  const from=current?.values ?? (last && performance.now()-last.time<1000 && last.width===group.clientWidth ? last.values : null);
  current?.animation?.cancel();
  // Commit the final geometry once. Animate only the transform, even across a tab rebuild.
  target.forEach((n,i)=>{
    if(current?.values[i]!==n)group.style.setProperty('--tab-'+'xywh'[i],n+'px');
  });
  const track={values:target};
  tracks.set(group,track);
  if(!from||reduced.matches||group.hasAttribute('data-dragging')||!target[2]||!target[3])return;
  const position=v=>'translate3d('+v[0]+'px,'+v[1]+'px,0) scale('+v[2]/target[2]+','+v[3]/target[3]+')';
  if(window.KeyframeEffect && 'pseudoElement' in KeyframeEffect.prototype){
    track.animation=group.animate([{transform:position(from)},{transform:position(target)}],
      {pseudoElement:'::before',duration:210,easing:'cubic-bezier(.2,.78,.24,1)'});
  }
}
function selectLens(group,hover){
  if(group.hasAttribute('data-dragging'))return;
  const item=hover || group.querySelector(':scope > [aria-current="page"], :scope > [aria-pressed="true"]');
  if(group.matches(".mast nav")){
    group.querySelector("[data-lit]")?.removeAttribute("data-lit");
    item?.setAttribute("data-lit","");
  }
  if(!item){group.style.setProperty('--lens-visible',0);return;}
  group.style.setProperty('--lens-visible',1);
  if(item.offsetWidth)moveLens(group,[item.offsetLeft,item.offsetTop,item.offsetWidth,item.offsetHeight]);
}
function enroll(el){
  if(watched.has(el))return;
  if(el.parentElement?.dataset.glass==='group' && el.matches('a,button')){
    // Labels can change size even while the outer track keeps a fixed width.
    watched.add(el);resize.observe(el);return;
  }
  if(el.parentElement?.closest(groups+',.calendarNav,.boardZoom') || !el.matches(selector))return;
  if(el.matches(lenses))el.dataset.lens='';
  if(!el.matches(glassControls))return;
  el.dataset.glass=el.matches(groups)?'group':'button';
  if(el.dataset.glass==='group'){watched.add(el);resize.observe(el);}
}
const scanSelector=selector+',:is('+groups+') > :is(a,button)';
function scan(root){
  if(!(root instanceof HTMLElement))return;
  enroll(root);
  if(root.childElementCount)for(const el of root.querySelectorAll(scanSelector))enroll(el);
}
scan(document.body);
new MutationObserver(records=>{
  const changed=new Set();
  let detached=false;
  for(const change of records){
    if(change.type==='attributes'){
      const group=change.target.parentElement;
      if(group?.dataset.glass==='group')changed.add(group);
      continue;
    }
    for(const el of change.addedNodes)scan(el);
    if(change.target.dataset?.glass==='group')changed.add(change.target);
    if(!detached)for(const el of change.removedNodes)if(el instanceof HTMLElement){detached=true;break;}
  }
  if(detached)for(const el of watched)if(!el.isConnected){resize.unobserve(el);watched.delete(el);}
  for(const group of changed)if(group.isConnected)selectLens(group);
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','aria-current']});
function aim(e){
  const item=e.target.closest?.('button,a'), group=item?.parentElement;
  if(group?.dataset.glass==='group' && (!group.querySelector('[aria-current="page"],[aria-pressed="true"]') || group.matches('.mast nav')))selectLens(group,item);
}
document.addEventListener('pointerover',aim);document.addEventListener('focusin',aim);
function leave(e){
  const group=e.target.closest?.('[data-glass=group]');
  if(group&&!group.contains(e.relatedTarget))selectLens(group);
}
document.addEventListener('pointerout',leave);document.addEventListener('focusout',leave);
const segments='[data-glass="group"]';
const options=group=>Array.from(group.querySelectorAll(':scope > button[aria-pressed]:enabled,:scope > a[href]'));
function remember(group){
  const values=tracks.get(group)?.values;
  if(!values)return;
  lastSelection.clear();
  lastSelection.set(groupKey(group),{values:values.slice(),time:performance.now(),width:group.clientWidth});
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  const group=e.target.closest?.(segments);
  if(!group)return;
  const items=options(group),i=items.indexOf(e.target);
  if(i<0||items.length<2)return;
  e.preventDefault();
  e.stopPropagation();
  const j=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowLeft'?-1:1)+items.length)%items.length;
  items[j].focus({preventScroll:true});
  if(items[j].tagName==='BUTTON'){
    const key=groupKey(group);
    items[j].click();
    if(!group.isConnected){
      const next=[...document.querySelectorAll(segments)].find(el=>groupKey(el)===key);
      if(next)options(next)[j]?.focus({preventScroll:true});
    }
  }
},true);
let slide,ignore;
document.addEventListener('click',e=>{
  const group=e.target.closest?.(segments);
  if(!group)return;
  if(ignore===group&&e.isTrusted&&e.detail){
    e.preventDefault();e.stopImmediatePropagation();ignore=null;return;
  }
  remember(group);
  if(!reduced.matches && e.target.closest('button[aria-pressed=false]')){
    const content=group.matches('.deskTabs')?'.deskBody':
      group.matches('.phaseTabs')?'.gallery':
      group.matches('.viewOptions')?'.kanban,.scroll':
      group.matches('.homeSections')?'.homeAgenda,.weekSummary':
      group.matches('.sourceTabs')?'.sourcerow':null;
    const frame=group.closest('.panel,.mobiDesktop,.workspaceIntro');
    if(content)requestAnimationFrame(()=>{
      const scope=frame?.isConnected?frame:document;
      reveal(scope.querySelectorAll(content));
    });
  }
},true);
document.addEventListener('dragstart',e=>{if(e.target.closest?.(segments))e.preventDefault()});
document.addEventListener('pointerdown',e=>{
  ignore=null;
  const group=e.target.closest?.(segments);
  if(!group||!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey)return;
  const items=options(group);
  if(items.length<2||!items.includes(e.target.closest('a,button')))return;
  slide={group,items,id:e.pointerId,x:e.clientX,y:e.clientY};
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(!slide||slide.id!==e.pointerId)return;
  const {group,items,x,y}=slide;
  if(!slide.pick){
    if(Math.abs(e.clientY-y)>Math.max(6,Math.abs(e.clientX-x))){slide=null;return;}
    if(Math.abs(e.clientX-x)<7||!group.isConnected)return;
    // Read the entire track before the first write. No layout reads while sliding.
    slide.left=group.getBoundingClientRect().left+group.clientLeft-group.scrollLeft;
    slide.width=group.clientWidth;
    slide.stops=items.map(item=>({
      item,center:item.offsetLeft+item.offsetWidth/2,top:item.offsetTop,w:item.offsetWidth,h:item.offsetHeight
    }));
    group.setPointerCapture(e.pointerId);
    group.dataset.dragging='';
  }
  const px=e.clientX-slide.left;
  const {item,top,w,h}=slide.stops.reduce((a,b)=>Math.abs(px-a.center)<Math.abs(px-b.center)?a:b);
  slide.pick=item;
  moveLens(group,[Math.max(3,Math.min(slide.width-w-3,px-w/2)),top,w,h]);
},{passive:true});
function releaseLens(e){
  if(!slide||slide.id!==e.pointerId)return;
  if(e.type==='lostpointercapture' && e.target!==slide.group)return;
  const {group,pick}=slide;
  slide=null;
  if(!pick)return;
  delete group.dataset.dragging;
  ignore=group;
  if(e.type==='pointerup'&&group.isConnected&&!pick.matches('[aria-current=page],[aria-pressed=true]'))pick.click();
  if(group.isConnected)selectLens(group);
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,releaseLens,true);
document.addEventListener('pointerdown',e=>{
  aim(e);
  const item=e.target.closest?.('a,button');
  if(!item?.closest('[data-glass]') || reduced.matches || item.disabled)return;
  // Press and release use separate targets. CSS retargets from the visible scale.
  item.classList.add('pressed');
  const release=()=>{
    item.classList.remove('pressed');
    for(const event of ['pointerup','pointercancel','blur'])window.removeEventListener(event,release,true);
  };
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,release,true);
},{passive:true});
