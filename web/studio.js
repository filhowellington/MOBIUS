import {setMascot} from './mascot.js';
import {workspaceFetch} from './session.js';
import {installNetwork} from './network.js';
import { knowledgeMap } from './knowledge.js';

async function startStudio() {
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const uid = () => crypto.randomUUID();
  const stage = $("#stage"), world = $("#world"), nodes = $("#nodes"), wires = $("#wires");
  const inspector = $("#inspector"), popup = $("#popup"), saveButton = $("#save");
  const query = new URLSearchParams(location.search);
  const statuses = ["A fazer","Em curso","Concluído"];
  const groups = ["Tarefa","Projeto","Matéria","Ideia"];
  const labels = {root:"Atividade",text:"Texto",file:"Arquivo",plan:"Planejamento"};
  const extent = 250000;
  const clamp = n => Math.max(-extent, Math.min(extent, Math.round(n)));
  const scaleRange = n => Math.max(.25,Math.min(2,n));
  const makeNode = (type,x,y,extra={}) => ({id:uid(),type,x:clamp(x),y:clamp(y),text:"",...extra});
  const status = message => { $("#state").textContent = message; };
  async function request(route, options) {
    const response = await workspaceFetch("/api/" + route,options);
    const data = await response.json();
    if(response.status===401){
      if(route==="state" && !document.querySelector(".node")) location.reload();
      else throw Error("Sessão encerrada. Entre em outra aba e salve novamente.");
    }
    if (!response.ok) throw Error(data.error || "Não foi possível concluir.");
    return data;
  }
  let snapshot = await request("state");
  let state = snapshot.state;
  setMascot(state.mascot);
  const brain = query.get("space")==="brain" ? knowledgeMap(state,query.get("scope")||"") : null;
  let savedLayout=brain?.saved;
  if(brain) {
    document.body.classList.add("knowledgeStudio");
    $('[data-menu="work"]').textContent="Mapa";
    $(".studioCaption small").textContent="MOBIUS / SEGUNDO CÉREBRO";
    const back=document.createElement("a");back.href=brain.parent;back.className="levelBack";back.textContent=brain.scope?"← Nível anterior":"← Central";if(brain.scope)$(".studioMenu").before(back);
  }
  const existingId = query.get("record");
  let original = existingId ? state.records.find(r => r.id === existingId) : null;
  if (existingId && !original) throw Error("Esta atividade foi removida.");
  const subjectField = state.fields.find(f => f.id === "subject");
  const initialSubject = subjectField?.options.includes(query.get("subject")) ? query.get("subject") : "";
  const record = structuredClone(original || {id:uid(),group:groups.includes(query.get("group"))?query.get("group"):"Tarefa",title:"",date:query.get("date") || "",status:"A fazer",priority:"Normal",cover:"folhagem",values:initialSubject?{subject:initialSubject}:{}});
  if (!original && query.get("project") && state.records.some(r => r.group==="Projeto" && r.id===query.get("project"))) record.projectId=query.get("project");
  function initialGraph() {
    const root = makeNode("root",0,88), plan = makeNode("plan",624,88), note = makeNode("text",310,-12);
    return {nodes:[root,note,plan],edges:[{a:root.id,b:note.id},{a:root.id,b:plan.id}]};
  }
  const graph = brain?.graph || record.canvas || initialGraph();
  if(brain) record.title=brain.title;
  record.canvas = graph;
  let zoom=1, offset={x:0,y:0}, tool="select", selected=graph.nodes.find(n=>n.type==="root").id;
  let dirty=false, saving=false, drag=null, linkStart=null, linkPoint=null, cutLine=null, insertion=null;
  const root = () => graph.nodes.find(n=>n.type==="root");
  const nodeById = id => graph.nodes.find(n=>n.id===id);
  const fileById = id => state.attachments.find(f=>f.id===id);
  const label = n => brain?.refs.get(n.id)?.title || (n.type==="root" ? record.title || "Nova atividade" : n.type==="file" ? fileById(n.file)?.name || "Arquivo" : labels[n.type]);
  const center = () => ({x:(innerWidth*.5-offset.x)/zoom, y:(innerHeight*.45-offset.y)/zoom});
  function changed() {
    dirty=true;
    status("Alterações pendentes");
    const mission=document.getElementById('practiceMobi')?.dataset.mission;
    if(!mission)return;
    let tip='';
    if(brain && mission==='rede'){
      const layout=brain.layout();
      const added=layout.links.some(e=>!savedLayout?.links.some(l=>
        (l.a===e.a&&l.b===e.b)||(l.a===e.b&&l.b===e.a)));
      tip=added?'Conexão pronta. Toque em Salvar para confirmar.':
        'Arraste a saída de um bloco até o outro e salve o mapa.';
    }else if(!brain && record.title.trim()){
      if(mission==='inicio' || mission==='projetos'){
        const type=mission==='inicio'?'Tarefa':'Projeto';
        tip=original?'Crie um novo registro para esta missão.':record.group===type?
          'Título preenchido. Toque em Salvar para concluir.':'Escolha o tipo '+type+' e salve.';
      }else if(mission==='estudio'){
        tip=graph.nodes.some(n=>n.type==='text'&&n.text.trim()&&!original?.canvas?.nodes.some(old=>old.id===n.id&&old.text===n.text))?
          'Nota pronta. Salve a atividade.':'Escreva uma ideia no bloco Texto e salve.';
      }
    }
    window.dispatchEvent(new CustomEvent('mobius-hint',{detail:tip}));
  }
  function position(e) { return {x:(e.clientX-offset.x)/zoom,y:(e.clientY-offset.y)/zoom}; }
  function camera() {
    world.style.transform = `translate(${offset.x}px,${offset.y}px) scale(${zoom})`;
    stage.style.backgroundSize = `${24*zoom}px ${24*zoom}px`;
    stage.style.backgroundPosition = `${offset.x}px ${offset.y}px`;
    $("#scale").textContent = Math.round(zoom*100)+"%";
  }
  function fit() {
    const minX=Math.min(...graph.nodes.map(n=>n.x)), maxX=Math.max(...graph.nodes.map(n=>n.x+242));
    const minY=Math.min(...graph.nodes.map(n=>n.y)), maxY=Math.max(...graph.nodes.map(n=>n.y+174));
    zoom = Math.max(.25,Math.min(1.25,(innerWidth-76)/(maxX-minX),(innerHeight-195)/(maxY-minY)));
    offset={x:(innerWidth-(maxX-minX)*zoom)/2-minX*zoom,y:(innerHeight-(maxY-minY)*zoom)/2-minY*zoom-12};
    camera();
  }
  function openView() {
    if(innerWidth>620){fit();return;}
    const focus=nodeById(query.get("node")) || nodeById(selected) || root();
    zoom=.95;
    offset={x:innerWidth/2-(focus.x+120)*zoom,y:Math.max(100,innerHeight*.27)-focus.y*zoom};
    camera();
  }
  function zoomAt(next,x=innerWidth/2,y=innerHeight/2) {
    const z=scaleRange(next);
    offset={x:x-(x-offset.x)*z/zoom,y:y-(y-offset.y)*z/zoom};
    zoom=z;camera();
  }
  function ports(n) {
    const el=document.getElementById("node-"+n.id);
    const height=el?.offsetHeight || 140;
    return {input:{x:n.x,y:n.y+45},output:{x:n.x+240,y:n.y+height-19}};
  }
  const curve=(a,b)=>{const d=Math.max(36,Math.abs(b.x-a.x)*.45);return `M ${a.x} ${a.y} C ${a.x+d} ${a.y} ${b.x-d} ${b.y} ${b.x} ${b.y}`;};
  function lines() {
    const points=new Map(graph.nodes.map(n=>[n.id,ports(n)]));
    wires.innerHTML=graph.edges.map((e,i)=>`<path data-edge="${i}" d="${curve(points.get(e.a).output,points.get(e.b).input)}"/>`).join("") +
      (linkStart && linkPoint ? `<path class="wireDraft" d="${curve(points.get(linkStart).output,linkPoint)}"/>`:"") +
      (cutLine ? `<path class="wireCut" d="M${cutLine.a.x} ${cutLine.a.y} L${cutLine.b.x} ${cutLine.b.y}"/>`:"");
  }
  function renderNodes() {
    nodes.innerHTML=graph.nodes.map(n=>{
      let body;
      const ref=brain?.refs.get(n.id);
      if(ref) body=`<strong>${escape(ref.title)}</strong><small>${escape(ref.detail)}${ref.branch?" · Explorar →":""}</small>`;
      else if(n.type==="root") body=`<strong>${escape(record.title||"Nova atividade")}</strong><small>${escape(record.values.subject || record.group)}</small>`;
      else if(n.type==="text") body=`<p class="${n.text?'':'placeholder'}">${escape(n.text||"Escrever uma nota…")}</p>`;
      else if(n.type==="plan") body=`<dl><dt>Status</dt><dd>${escape(record.status)}</dd><dt>Prazo</dt><dd>${escape(record.date?record.date.split("-").reverse().join("/"):"Sem prazo")}</dd><dt>Prioridade</dt><dd>${escape(record.priority)}</dd></dl>`;
      else body=`<strong>${escape(label(n))}</strong><small>${escape(fileById(n.file)?.status || "Original indisponível")}</small>`;
      return `<article class="node ${n.type}" id="node-${escape(n.id)}" data-node="${escape(n.id)}" style="left:${n.x}px;top:${n.y}px" tabindex="0" aria-label="${escape(label(n))}" aria-selected="${n.id===selected}"><header><i></i>${escape(ref?.label || labels[n.type])}<span>⠿</span></header><button class="nodeBody" data-inspect="${escape(n.id)}">${body}</button><b class="inPort" aria-hidden="true"></b><button class="outPort" aria-label="Conectar ${escape(label(n))}" data-port="${escape(n.id)}"></button></article>`;
    }).join("");
    $("#caption").textContent=record.title || "Nova atividade";
    document.title=(record.title || "Nova atividade")+" · MOBIUS";
    lines();
  }
  function select(id) {
    selected=id;
    nodes.querySelectorAll("[data-node]").forEach(el=>el.setAttribute("aria-selected",String(el.dataset.node===id)));
  }
  const optionList=(items,value)=>items.map(([key,name])=>`<option value="${escape(key)}" ${key===value?"selected":""}>${escape(name)}</option>`).join("");
  const choices=(name,caption,items,value)=>`<label>${escape(caption)}<select name="${escape(name)}">${optionList(items.map(v=>Array.isArray(v)?v:[v,v]),value)}</select></label>`;
  const field=(name,caption,value,type="text")=>`<label>${escape(caption)}<input name="${escape(name)}" type="${type}" value="${escape(value)}"></label>`;
  function inspect(id,focus=false) {
    const n=nodeById(id); if(!n)return;
    select(id); popup.hidden=true;
    let fields="";
    const ref=brain?.refs.get(n.id);
    if(ref){
      fields=`<h2>${escape(ref.title)}</h2><p>${escape(ref.detail)}</p>`+
        (ref.branch?`<a class="branchLink" href="${escape(ref.branch)}">Explorar vínculos →</a>`:"")+
        (ref.href?`<a class="branchLink" href="${escape(ref.href)}" target="_blank" rel="noopener">${escape(ref.action)} ↗</a>`:"")+
        (n.type==="root"?`<a class="branchLink" href="${escape(brain.create)}" target="_blank" rel="noopener">Nova atividade ↗</a>`:"");
    } else if(n.type==="root"||n.type==="plan") {
      const props=state.fields.map(f=>["status","select"].includes(f.type)?choices("v_"+f.id,f.name,["",...f.options],record.values[f.id]):field("v_"+f.id,f.name,record.values[f.id],f.type==="date"?"date":"text")).join("");
      fields=field("title","Título",record.title)+choices("group","Tipo",groups,record.group)+choices("status","Status",statuses,record.status)+field("date","Prazo",record.date,"date")+choices("priority","Prioridade",["Normal","Alta"],record.priority)+props;
      if(record.group!=="Projeto") fields+=choices("projectId","Projeto superior",[["","Sem projeto"],...state.records.filter(r=>r.group==="Projeto" && r.id!==record.id).map(r=>[r.id,r.title])],record.projectId);
    } else if(n.type==="text") fields=`<label>Conteúdo<textarea name="text" rows="8" placeholder="Escreva aqui…">${escape(n.text)}</textarea></label>`;
    else fields=`<p>${escape(label(n))}</p><a href="/api/file/${encodeURIComponent(n.file)}" download>Baixar original ↗</a>`;
    inspector.innerHTML=`<header><b>${escape(ref?.label||labels[n.type])}</b><button data-command="close" aria-label="Fechar propriedades">×</button></header>${fields}${n.type!=="root"?'<button class="remove" data-command="remove">Remover bloco</button>':""}`;
    inspector.hidden=false;
    if(focus) inspector.querySelector("input,textarea,select")?.focus();
  }
  inspector.addEventListener("input",e=>{
    const el=e.target, key=el.name, n=nodeById(selected); if(!key || !n)return;
    if(key==="text") n.text=el.value;
    else if(key.startsWith("v_")) record.values[key.slice(2)]=el.value;
    else record[key]=el.value;
    if(key==="group" && el.value==="Projeto") delete record.projectId;
    changed();renderNodes();
    if(key==="group")inspect(selected);
  });
  function setTool(mode) {
    tool=mode;stage.dataset.tool=tool;
    document.querySelectorAll("[data-tool]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tool===mode)));
    popup.hidden=true;
  }
  function addNode(type,point,extra) {
    // Keep the connector of an existing block reachable when inserting from a menu.
    const slots=graph.nodes.map(node=>({x:node.x,y:node.y,h:ports(node).output.y-node.y+19}));
    const candidates=[point,...slots.flatMap(p=>[{x:p.x,y:p.y+p.h+36},{x:p.x+284,y:p.y},{x:p.x-284,y:p.y},{x:p.x,y:p.y-182}])];
    const free=candidates.filter(c=>slots.every(p=>c.x+262<=p.x || p.x+262<=c.x || c.y+152<=p.y || p.y+p.h+18<=c.y));
    free.sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y));
    const place=free[0]||point;
    const n=makeNode(type,place.x,place.y,extra);
    graph.nodes.push(n);selected=n.id;changed();renderNodes();setTool("select");inspect(n.id,type==="text");
  }
  function removeSelected() {
    if(!selected || selected===root().id)return;
    graph.nodes=graph.nodes.filter(n=>n.id!==selected);
    graph.edges=graph.edges.filter(e=>e.a!==selected && e.b!==selected);
    selected=root().id;linkStart=null;inspector.hidden=true;changed();renderNodes();
  }
  function connect(from,to) {
    if(from===to || graph.edges.some(e=>(e.a===from&&e.b===to)||(e.a===to&&e.b===from)))return;
    graph.edges.push({a:from,b:to});changed();
  }
  function showMenu(title,items,x,y) {
    popup.innerHTML=`<strong>${escape(title)}</strong>`+items.map(([key,name])=>`<button data-command="${escape(key)}">${escape(name)}</button>`).join("");
    popup.hidden=false;
    popup.style.left=Math.max(8,Math.min(x,innerWidth-popup.offsetWidth-8))+"px";
    popup.style.top=Math.max(8,Math.min(y,innerHeight-popup.offsetHeight-8))+"px";
    popup.querySelector("button")?.focus();
  }
  function fileMenu(point,x,y) {
    insertion=point;
    showMenu("Arquivo",[["upload","Importar PDF, DOCX ou TXT…"],...state.attachments.map(f=>["file:"+f.id,f.name])],x,y);
  }
  function insertMenu(point,x,y) {
    insertion=point;
    showMenu("Inserir bloco",[["text","Texto"],["files","Arquivo"],...(brain?[["activity","Nova atividade ↗"]]:[["plan","Planejamento"]])],x,y);
  }
  async function save() {
    if(saving)return;
    if(!record.title.trim()){inspect(root().id,true);status("Dê um título à atividade.");return;}
    saving=true;saveButton.disabled=true;document.body.inert=true;
    try {
      const latest=await request("state");
      if(brain){
        const layouts=latest.state.knowledgeLayouts || [];
        const index=layouts.findIndex(l=>l.scope===brain.scope);
        if(JSON.stringify(layouts[index])!==JSON.stringify(savedLayout))throw Error("O mapa mudou em outra aba. Reabra este nível para carregar as alterações.");
        const next=brain.layout();
        if(index<0)layouts.push(next);else layouts[index]=next;
        latest.state.knowledgeLayouts=layouts;
        const result=await request("save",{method:"POST",headers:{"Content-Type":"application/json","X-Mobius":"local"},body:JSON.stringify(latest)});
        state=result.state;savedLayout=structuredClone(state.knowledgeLayouts.find(l=>l.scope===brain.scope));dirty=false;status("Salvo neste computador");notify();return;
      }
      const other=latest.state.records.find(r=>r.id===record.id);
      if(JSON.stringify(other||null)!==JSON.stringify(original||null))throw Error("Outra aba alterou a atividade. Use Atividade → Salvar como cópia.");
      const obj=structuredClone(record);obj.title=obj.title.trim();
      if(obj.group==="Matéria") {
        const f=latest.state.fields.find(f=>f.id==="subject");
        if(f){const title=obj.values.subject || obj.title;if(!f.options.includes(title))f.options.push(title);obj.values.subject=title;}
      }
      if(obj.group!=="Projeto") for(const child of latest.state.records) if(child.projectId===obj.id)delete child.projectId;
      if(other)latest.state.records[latest.state.records.indexOf(other)]=obj;else latest.state.records.push(obj);
      const result=await request("save",{method:"POST",headers:{"Content-Type":"application/json","X-Mobius":"local"},body:JSON.stringify(latest)});
      state=result.state;original=structuredClone(state.records.find(r=>r.id===record.id));
      record.title=obj.title;dirty=false;status("Salvo neste computador");
      history.replaceState(null,"","/studio.html?record="+encodeURIComponent(record.id));
      notify();renderNodes();
    } catch(error){status(error.message);}
    finally {saving=false;saveButton.disabled=false;document.body.inert=false;}
  }
  const channel=new BroadcastChannel("mobius-updates");
  if(brain) channel.addEventListener("message",()=>{if(!dirty&&!saving)location.reload();else status("O espaço mudou em outra aba · alterações locais pendentes");});
  function notify(){channel.postMessage("saved");}
  async function command(key) {
    const bounds=popup.getBoundingClientRect();
    popup.hidden=true;
    if(key==="close"){inspector.hidden=true;return;}
    if(key==="props"){inspect(selected||root().id,true);return;}
    if(key==="remove"){removeSelected();return;}
    if(key==="save"){await save();return;}
    if(key==="restore" && brain){brain.restoreReferences();changed();renderNodes();return;}
    if(key==="activity" && brain){window.open(brain.create,"_blank","noopener");return;}
    if(key==="sheet"){window.open("/#registro/"+encodeURIComponent(record.id),"_blank","noopener");return;}
    if(key==="copy"){
      const ids=new Map(graph.nodes.map(n=>[n.id,uid()]));
      for(const node of graph.nodes)node.id=ids.get(node.id);
      for(const edge of graph.edges){edge.a=ids.get(edge.a);edge.b=ids.get(edge.b);}
      selected=ids.get(selected)||root().id;
      record.id=uid();original=null;record.title=(record.title||"Atividade")+" (cópia)";changed();await save();return;}
    if(key==="fit"){fit();return;}
    if(key==="cut"){setTool("cut");return;}
    if(key==="upload"){$("#upload").click();return;}
    const point=insertion || center();
    if(key==="files"){fileMenu(point,bounds.left,bounds.top);return;}
    if(key.startsWith("file:")){addNode("file",point,{file:key.slice(5)});return;}
    if(key==="text"||key==="plan"){addNode(key,point);return;}
    if(key==="link"){showMenu("Conectar a",graph.nodes.filter(n=>n.id!==selected).map(n=>["target:"+n.id,label(n)]),bounds.left,bounds.top);return;}
    if(key.startsWith("target:")){connect(selected,key.slice(7));lines();}
  }
  $("#upload").addEventListener("change",async e=>{
    const file=e.target.files[0];e.target.value="";if(!file)return;
    try {
      status("Importando arquivo…");
      const current=await request("state");
      const result=await request("import",{method:"POST",headers:{"X-Mobius":"local","X-Revision":String(current.rev),"X-Name":encodeURIComponent(file.name)},body:file});
      state=result.state;const owner=state.attachments.at(-1);
      addNode("file",insertion||center(),{file:owner.id});notify();
    } catch(error){status(error.message);}
  });
  document.addEventListener("click",e=>{
    const button=e.target.closest("button");if(!button)return;
    if(button.dataset.command){command(button.dataset.command).catch(err=>status(err.message));return;}
    if(button.id==="save"){save();return;}
    const rect=button.getBoundingClientRect();
    if(button.dataset.menu){
      const menu=button.dataset.menu;
      if(menu==="insert"){insertMenu(center(),rect.left,rect.bottom+6);return;}
      if(menu==="help"){
        popup.innerHTML="<strong>Controles</strong><p>Clique no fundo para inserir. Arraste o cabeçalho para mover um bloco. Arraste sua alça até outro bloco para conectar. Use a roda para aproximar e a mão para mover a tela.</p><p>Setas movem o bloco selecionado. Enter edita. Ctrl+S salva. Esc fecha.</p><button type='button' data-tutorial-open>Abrir tutorial</button>";
        popup.style.left=Math.min(rect.left,innerWidth-240)+"px";popup.style.top=rect.bottom+6+"px";popup.hidden=false;return;
      }
      const items=menu==="work"&&brain?[["save","Salvar mapa"],["restore","Mostrar vínculos do espaço"],["activity","Nova atividade ↗"],["fit","Enquadrar blocos"]]:menu==="work"?[["save","Salvar atividade"],["copy","Salvar como cópia"],...(original?[["sheet","Ficha do registro ↗"]]:[]),["fit","Enquadrar blocos"]]:[["props","Editar bloco selecionado"],["link","Conectar blocos…"],["cut","Cortar conexões"],["remove","Remover bloco selecionado"]];
      showMenu(menu==="work"?(brain?"Mapa":"Atividade"):"Editar",items,rect.left,rect.bottom+6);return;
    }
    const next=button.dataset.tool;
    if(next==="fit")fit();else if(next==="in"||next==="out")zoomAt(zoom*(next==="in"?1.2:1/1.2));
    else if(next==="file")fileMenu(center(),rect.left,rect.top-120);
    else if(next)setTool(next);
  });
  function cutConnections(a,b) {
    const orient=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    const crossed=new Set();
    for(const path of wires.querySelectorAll("[data-edge]")){
      const length=path.getTotalLength(), steps=Math.max(1,Math.ceil(length/8));
      let p=path.getPointAtLength(0);
      for(let i=1;i<=steps;i++){
        const q=path.getPointAtLength(length*i/steps);
        if(orient(a,b,p)*orient(a,b,q)<0 && orient(p,q,a)*orient(p,q,b)<0){crossed.add(Number(path.dataset.edge));break;}
        p=q;
      }
    }
    if(crossed.size){graph.edges=graph.edges.filter((_,i)=>!crossed.has(i));changed();}
  }
  stage.addEventListener("pointerdown",e=>{
    if(e.button!==0 && e.button!==1)return;
    if(saving||drag)return;
    const menuOpen=!popup.hidden;popup.hidden=true;
    const el=e.target.closest("[data-node]"),n=nodeById(el?.dataset.node);
    const a=position(e);
    const mode=(tool==="pan"||e.button===1)?"pan":tool==="cut"||e.shiftKey?"cut":e.target.closest("[data-port]")?"link":n?"node":"background";
    if(n){select(n.id);if(!inspector.hidden)inspect(n.id);}
    drag={mode,pid:e.pointerId,x:e.clientX,y:e.clientY,a,old:{...offset},n,nx:n?.x,ny:n?.y,moved:false,menuOpen,body:Boolean(e.target.closest(".nodeBody"))};
    if(mode==="link"){linkStart=n.id;linkPoint=a;}
    stage.setPointerCapture(e.pointerId);e.preventDefault();
  });
  const mesh=$("#mesh"), brush=mesh.getContext("2d");
  const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
  let meshFrame=0, cursor;
  function drawMesh() {
    meshFrame=0;
    if(!cursor || reduceMotion.matches || !brush){mesh.hidden=true;return;}
    const size=360, r=size/2, step=24*zoom, left=cursor.x-r, top=cursor.y-r;
    mesh.hidden=false;
    mesh.style.transform="translate("+left+"px,"+top+"px)";
    brush.clearRect(0,0,size,size);
    const warp=(x,y)=>{
      const dx=x-r,dy=y-r,d=Math.hypot(dx,dy),w=Math.max(0,1-d/r);
      return [x+dx*w*w*.42,y+dy*w*w*.42,w];
    };
    const first=(origin,start)=>((origin-start)%step+step)%step;
    for(let x=first(offset.x,left);x<size;x+=step) for(let y=first(offset.y,top);y<size;y+=step) {
      const [px,py,w]=warp(x,y);if(w<=0)continue;
      brush.strokeStyle="rgba(172,185,162,"+(w*.18)+")";
      brush.beginPath();brush.moveTo(px,py);brush.lineTo(...warp(x+step,y).slice(0,2));
      brush.moveTo(px,py);brush.lineTo(...warp(x,y+step).slice(0,2));brush.stroke();
      brush.fillStyle="rgba(210,221,194,"+(w*.55)+")";brush.beginPath();brush.arc(px,py,1.2,0,Math.PI*2);brush.fill();
    }
  }
  stage.addEventListener("pointerleave",()=>{cursor=null;mesh.hidden=true;});
  stage.addEventListener("pointermove",e=>{
    if(!drag){
      if(e.pointerType==="mouse"){cursor={x:e.clientX,y:e.clientY};if(!meshFrame)meshFrame=requestAnimationFrame(drawMesh);stage.style.setProperty("--mx",e.clientX+"px");stage.style.setProperty("--my",e.clientY+"px");}
      return;
    }
    if(e.pointerId!==drag.pid)return;
    const d=drag, dx=e.clientX-d.x, dy=e.clientY-d.y;
    d.moved ||= Math.abs(dx)+Math.abs(dy)>4;
    if(!d.moved)return;
    if(d.mode==="pan"||d.mode==="background"){offset={x:d.old.x+dx,y:d.old.y+dy};camera();}
    if(d.mode==="node"){
      d.n.x=clamp(d.nx+dx/zoom);d.n.y=clamp(d.ny+dy/zoom);
      const el=document.getElementById("node-"+d.n.id);el.style.left=d.n.x+"px";el.style.top=d.n.y+"px";lines();
    }
    if(d.mode==="link"){linkPoint=position(e);lines();}
    if(d.mode==="cut"){cutLine={a:d.a,b:position(e)};lines();}
  });
  function endDrag(e,cancel=false) {
    if(!drag || e.pointerId!==drag.pid)return;
    const d=drag;drag=null;
    if(d.mode==="node"){
      if(cancel){d.n.x=d.nx;d.n.y=d.ny;renderNodes();}
      else if(d.moved)changed();
      else if(d.body)inspect(d.n.id,true);
      else document.getElementById("node-"+d.n.id)?.focus({preventScroll:true});
    }
    if(d.mode==="link"&&!cancel){
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-node]")?.dataset.node;
      if(target&&target!==linkStart)connect(linkStart,target);
      else if(!d.moved)command("link");
    }
    if(d.mode==="cut" && !cancel)cutConnections(d.a,position(e));
    if(d.mode==="background" && !d.moved && !cancel && !d.menuOpen){
      inspector.hidden=true;
      if(tool==="text")addNode("text",d.a);else insertMenu(d.a,e.clientX,e.clientY);
    }
    linkStart=null;linkPoint=null;cutLine=null;lines();
  }
  stage.addEventListener("pointerup",e=>endDrag(e));
  stage.addEventListener("pointercancel",e=>endDrag(e,true));
  stage.addEventListener("wheel",e=>{e.preventDefault();zoomAt(zoom*Math.exp(-Math.sign(e.deltaY)*.1),e.clientX,e.clientY);},{passive:false});
  document.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();save();return;}
    if(e.key==="Escape"){popup.hidden=true;inspector.hidden=true;setTool("select");stage.focus();return;}
    if(e.target.closest("input,textarea,select"))return;
    const id=e.target.closest("[data-node]")?.dataset.node;
    if(id){select(id);const n=nodeById(id);
      if(e.key==="Enter"){e.preventDefault();if(e.target.matches("[data-port]"))command("link");else inspect(id,true);}
      if(e.key==="Delete"){removeSelected();}
      const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
      if(directions[e.key]){e.preventDefault();const [x,y]=directions[e.key];n.x=clamp(n.x+x*12);n.y=clamp(n.y+y*12);changed();renderNodes();document.getElementById("node-"+id).focus();}
    }
  });
  window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
  window.addEventListener("resize",openView);
  const icons={select:"m5 3 14 10-7 1-4 6z",pan:"M8 12V7a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6c0 4-3 7-7 7-3 0-4-1-6-4l-3-5a1.5 1.5 0 0 1 2-2l2 2",text:"M4 6V4h16v2M12 4v16m-4 0h8",file:"M6 3h8l4 4v14H6zM14 3v5h4",cut:"m8 8 12 12M8 16 20 4M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0"};
  for(const [name,path] of Object.entries(icons)) document.querySelector('[data-tool="'+name+'"]').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  renderNodes();openView();setTool("select");saveButton.disabled=false;
  if(brain)installNetwork(brain,()=>state,id=>{select(id);inspect(id,true);document.getElementById("node-"+id)?.focus({preventScroll:true});},kind=>{if(kind==="file"){fileMenu(center(),innerWidth/2,innerHeight/2);return;}addNode(kind,center());connect(root().id,selected);lines();});
  status(original||brain?"Salvo neste computador":"Rascunho local");
  if(!original && !brain)inspect(root().id,true);
  if(nodeById(query.get("node")))inspect(query.get("node"),true);
}
startStudio().catch(error=>{document.querySelector("#state").textContent=error.message;});
