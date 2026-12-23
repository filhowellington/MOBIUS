import {neuralField} from './neural-field.js';
import {knowledgeMap} from './knowledge.js';

const ns='http://www.w3.org/2000/svg';
function svg(tag,attrs,parent){
  const el=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  parent.append(el);return el;
}
function branchScope(ref){return ref?.branch?new URL(ref.branch,location.origin).searchParams.get('scope'):null;}

export function installNetwork(brain,getState,openBlock,insertBlock) {
  const toggle=document.createElement('div');
  toggle.className='mapModes';toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Visualização do Segundo Cérebro');
  toggle.innerHTML='<button class="glassControl" aria-pressed="true">Blocos</button><button class="glassControl" aria-pressed="false">Rede</button>';
  const panel=document.createElement('section');panel.className='networkView';panel.hidden=true;
  panel.setAttribute('aria-label','Rede de conhecimento');
  panel.innerHTML='<canvas class="neuralField" aria-hidden="true"></canvas><header><small>Segundo Cérebro</small><h2 class="networkTitle" aria-level="1"></h2><p>Arraste para navegar. Selecione um ponto para explorar.</p></header><svg tabindex="0" viewBox="-510 -350 1020 700" role="group" aria-label="Relações entre os blocos"></svg><aside aria-live="polite"><small></small><h2></h2><button class="glassControl" type="button">Abrir no editor ↗</button></aside>';
  const zoomTools=document.createElement("nav");
  zoomTools.className="networkZoom";zoomTools.setAttribute("aria-label","Zoom da rede");
  zoomTools.innerHTML='<button class="glassControl" aria-label="Diminuir rede">−</button><button class="glassControl" aria-label="Enquadrar rede">100%</button><button class="glassControl" aria-label="Ampliar rede">+</button>';
  const rotateTools=document.createElement('nav');rotateTools.className='networkOrbit';
  rotateTools.setAttribute('aria-label','Rotação da rede');
  rotateTools.innerHTML='<button class="glassControl" aria-label="Girar para a esquerda">↶</button><button class="glassControl" aria-label="Girar para a direita">↷</button>';
  const neighbors=document.createElement('div');neighbors.className='neighborList';
  panel.querySelector('aside').append(neighbors);
  panel.append(zoomTools,rotateTools);
  document.body.append(panel,toggle);
  const screen=panel.querySelector('svg'),details=panel.querySelector('aside');
  const [blocks,network]=toggle.children;
  let active, zoom=1, pan={x:0,y:0}, drag;
  let yaw=0,pitch=0,project=()=>{},scale=1,entries=new WeakMap();
  const offsets=new Map();
  const field=neuralField(panel.querySelector('canvas'),()=>({x:pan.x,y:pan.y,scale}));
  const zoomButtons=zoomTools.querySelectorAll('button');
  let w=0,h=0,baseScale=1;
  function measure(){
    w=screen.clientWidth;h=screen.clientHeight;
    baseScale=Math.max(.63,Math.min(w/880,h/620));
  }
  function camera(){
    if(!w||!h)return;
    scale=baseScale*zoom;
    screen.setAttribute('viewBox',[pan.x-w/(2*scale),pan.y-h/(2*scale),w/scale,h/scale].join(' '));
    const label=Math.round(zoom*100)+'%';
    if(zoomButtons[1].textContent!==label)zoomButtons[1].textContent=label;
    field.refresh();
  }
  new ResizeObserver(()=>{if(!panel.hidden){measure();camera();project(true);}}).observe(screen);
  function magnify(factor,x=0,y=0){
    const old=scale;
    zoom=Math.max(.35,Math.min(5,zoom*factor));scale=baseScale*zoom;
    pan.x+=x*(1/old-1/scale);pan.y+=y*(1/old-1/scale);camera();
  }
  rotateTools.onclick=e=>{const b=e.target.closest('button');if(b){yaw+=(b===rotateTools.firstElementChild?-.24:.24);project();}};
  zoomButtons[0].onclick=()=>magnify(1/1.3);
  zoomButtons[1].onclick=()=>{yaw=pitch=0;zoom=1;pan={x:0,y:0};offsets.clear();project();camera();};
  zoomButtons[2].onclick=()=>magnify(1.3);
  screen.addEventListener('wheel',e=>{
    e.preventDefault();const r=screen.getBoundingClientRect();
    magnify(e.deltaY<0?1.12:1/1.12,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  screen.addEventListener('keydown',e=>{
    const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(!moves[e.key])return;e.preventDefault();const [dx,dy]=moves[e.key];
    pan.x+=dx*56/scale;pan.y+=dy*56/scale;camera();
  });
  const fingers=new Map();
  let pinch;
  function touchPair(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  screen.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(e.pointerType==='touch'){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size>=2){
        screen.setPointerCapture(e.pointerId);
        const pair=touchPair(),r=screen.getBoundingClientRect();
        pinch={distance:pair.distance,zoom,x:pan.x+(pair.x-r.left-r.width/2)/scale,y:pan.y+(pair.y-r.top-r.height/2)/scale};
        drag=null;return;
      }
    }
    if(drag)return;
    const el=e.target.closest('.netPoint'),node=entries.get(el);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:{...pan},node,origin:{...offsets.get(node?.key)},yaw,rotate:e.altKey,pitch};
    (el||screen).setPointerCapture(e.pointerId);
  });
  screen.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch && fingers.size>=2){
      const pair=touchPair(),r=screen.getBoundingClientRect();
      zoom=Math.max(.35,Math.min(5,pinch.zoom*pair.distance/pinch.distance));scale=baseScale*zoom;
      pan={x:pinch.x-(pair.x-r.left-r.width/2)/scale,y:pinch.y-(pair.y-r.top-r.height/2)/scale};camera();return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.node){
      offsets.set(drag.node.key,{x:(drag.origin.x||0)+dx/scale,y:(drag.origin.y||0)+dy/scale});project();
    }else if(drag.rotate){
      yaw=drag.yaw+dx*.005;pitch=Math.max(-1,Math.min(1,drag.pitch-dy*.004));project();
    }else{pan={x:drag.pan.x-dx/scale,y:drag.pan.y-dy/scale};camera();}
  });
  function release(e){
    fingers.delete(e.pointerId);
    if(drag?.id===e.pointerId)drag=null;
    if(fingers.size<2)pinch=null;
  }
  screen.addEventListener('pointerup',release);
  screen.addEventListener('pointercancel',release);
  screen.addEventListener('lostpointercapture',release);
  function switchTo(show){
    document.body.classList.toggle('showNetwork',show);panel.hidden=!show;
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      (show?panel:document.querySelector('#stage')).animate([{opacity:.4},{opacity:1}],{duration:260,easing:'ease-out'});
    }
    blocks.setAttribute('aria-pressed',String(!show));network.setAttribute('aria-pressed',String(show));
    field.show(show);drag=null;if(show){measure();camera();draw();}
  }
  blocks.onclick=()=>switchTo(false);network.onclick=()=>switchTo(true);
  function draw(){
    const state=getState();
    screen.replaceChildren();
    panel.querySelector('.networkTitle').textContent=brain.scope?brain.title:'Rede de conhecimento';
    const group=svg('g',{},screen);
    const all=[],paths=[],main=new Map();
    const itemTitle=(n,ref)=>ref?.title||(n.type==='file'?state.attachments.find(f=>f.id===n.file)?.name:null)||n.text||'Nota';
    function item(n,ref,x,y,level,scope){
      const entry={n,ref,x,y,level,scope,key:JSON.stringify([scope,n.id]),title:itemTitle(n,ref)};
      all.push(entry);return entry;
    }
    const hub=brain.graph.nodes.find(n=>n.type==='root');
    main.set(hub.id,item(hub,brain.refs.get(hub.id),0,0,0,brain.scope));
    const satellites=brain.graph.nodes.filter(n=>n!==hub);
    satellites.forEach((n,i)=>{
      const angle=-2.55+i*2*Math.PI/satellites.length;
      const radius=satellites.length===1?165:225+(i%2)*24;
      const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius*.84,ref=brain.refs.get(n.id);
      const entry=item(n,ref,x,y,1,brain.scope);main.set(n.id,entry);
      const childScope=branchScope(ref);
      if(!childScope)return;
      const child=knowledgeMap(state,childScope);
      const children=child.graph.nodes.filter(c=>c.type!=='root');
      const sub=new Map([['hub',entry]]);
      children.forEach((c,j)=>{
        const phi=angle+j*2.399963, len=34+Math.sqrt((j+1)/children.length)*65;
        const childRef=child.refs.get(c.id);
        const leaf=item(c,childRef,x+Math.cos(phi)*len,y+Math.sin(phi)*len,2,childScope);
        sub.set(c.id,leaf);
        const nestedScope=branchScope(childRef);
        if(!nestedScope)return;
        const nested=knowledgeMap(state,nestedScope);
        const nestedItems=nested.graph.nodes.filter(g=>g.type!=='root');
        const nestedNodes=new Map([['hub',leaf]]);
        nestedItems.forEach((g,k)=>{
          const a=phi+(k+.4)*2*Math.PI/nestedItems.length;
          nestedNodes.set(g.id,item(g,nested.refs.get(g.id),leaf.x+Math.cos(a)*29,leaf.y+Math.sin(a)*29,3,nestedScope));
        });
        nested.graph.edges.forEach(e=>paths.push([nestedNodes.get(e.a),nestedNodes.get(e.b)]));
      });
      child.graph.edges.forEach(e=>paths.push([sub.get(e.a),sub.get(e.b)]));
    });
    brain.graph.edges.forEach(e=>paths.push([main.get(e.a),main.get(e.b)]));
    const empty=all.length===1;
    if(empty){
      const starts=[['text','Criar nota',-215,-94],['plan','Adicionar plano',205,-65],['file','Anexar arquivo',90,157]];
      for(const [kind,title,x,y] of starts){
        const action=item({id:'start:'+kind},{label:'Adicionar ao mapa',title},x,y,1,brain.scope);
        action.kind=kind;paths.push([main.get(hub.id),action]);
      }
    }
    const lines=svg('g',{class:'networkLines','aria-hidden':'true'},group);
    const links=paths.filter(([a,b])=>a&&b).map(([a,b])=>({a,b,el:svg('line',{},lines)}));
    all.forEach((p,i)=>p.z=p.level ? Math.sin(i*2.39996)*Math.min(95,28+p.level*24):0);
    project=(measure=false)=>{
      if(measure)for(const p of all)if(p.caption)p.captionWidth=p.caption.getComputedTextLength();
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      // Reserve room for first-level captions on narrow phones. Use the
      // unzoomed width so dragging and pinching still move the whole map.
      const baseWidth=w/baseScale;
      const spreadX=w<600?Math.min(1,baseWidth/650):Math.max(1,baseWidth/760);
      const spreadY=w<600?1:Math.max(1,h/baseScale/650);
      function position(p){
        const x=p.x*cy+p.z*sy,z=p.z*cy-p.x*sy;
        const depth=z*cp+p.y*sp,scale=900/(900-depth*.42);
        p.px=x*scale*spreadX;p.py=(p.y*cp-z*sp)*scale*spreadY;
        return scale;
      }

      for(const p of all){
        const size=position(p);
        if(p.caption){
          const room=Math.max(0,baseWidth/2-15-p.captionWidth*size/2);
          const labelX=Math.max(-room,Math.min(room,p.px));
          p.caption.setAttribute('x',(labelX-p.px)/size);
        }
        const offset=offsets.get(p.key);
        if(offset){p.px+=offset.x;p.py+=offset.y;}
        p.el.setAttribute('transform','translate('+p.px+' '+p.py+') scale('+size+')');
      }
      for(const {a,b,el} of links){el.setAttribute('x1',a.px);el.setAttribute('y1',a.py);el.setAttribute('x2',b.px);el.setAttribute('y2',b.py);}
    };
    function select(entry){
      active=entry;
      details.querySelector('button').textContent=entry.kind?entry.title+' ↗':empty?'Criar primeira nota ↗':'Abrir no editor ↗';
      details.querySelector('small').textContent=entry.ref?.label || (entry.n.type==='file'?'Arquivo':'Nota');
      details.querySelector('h2').textContent=entry.title;
      const adjacent=new Set();
      for(const {a,b,el} of links){
        const linked=a===entry||b===entry;
        el.classList.toggle('traced',linked);
        if(linked)adjacent.add(a===entry?b:a);
      }
      for(const p of all){p.el.classList.toggle('chosen',p===entry);p.el.classList.toggle('distant',entry.level!==0&&p!==entry&&!adjacent.has(p));}
      neighbors.replaceChildren();
      for(const p of empty?[]:adjacent){
        const b=document.createElement('button');b.textContent=p.title;b.title='Seguir vínculo com '+p.title;
        b.onclick=()=>{select(p);p.el.focus();};neighbors.append(b);
      }
    }
    for(const entry of all){
      const {x,y,level,title}=entry;
      const dot=svg('g',{transform:'translate('+x+' '+y+')',role:'button',tabindex:'0','aria-label':title,class:'netPoint level'+level},group);
      entry.el=dot;entries.set(dot,entry);
      svg('title',{},dot).textContent=title;
      svg('circle',{r:level===0?18:level===1?11:6,class:'halo'},dot);
      svg('circle',{r:level===0?9:level===1?5.5:level===2?3.8:2.6,class:'pin'},dot);
      svg('circle',{r:level>=2?8:15,fill:'transparent'},dot);
      if(level<2){
        entry.caption=svg('text',{y:level===0?32:24,'text-anchor':'middle'},dot);
        entry.caption.textContent=title.length>23?title.slice(0,22)+'…':title;
      }
      dot.addEventListener('click',()=>select(entry));
      dot.addEventListener('focus',()=>select(entry));
      dot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(entry);details.querySelector('button').focus();}});
    }
    details.querySelector('button').dataset.create=String(empty);
    project(true);select(main.get(hub.id));
  }
  details.querySelector('button').onclick=()=>{
    if(details.querySelector('button').dataset.create==='true'){switchTo(false);insertBlock(active.kind||'text');return;}
    if(active.scope===brain.scope){switchTo(false);openBlock(active.n.id);}
    else location.assign('/studio.html?'+new URLSearchParams({space:'brain',scope:active.scope,node:active.n.id}));
  };
  if(new URLSearchParams(location.search).get('view')==='network')switchTo(true);
}
