// Each level is a view over the workspace. Only the user's layout and added blocks are stored.
export function knowledgeMap(state, scope = '') {
  const recordById = new Map(state.records.map(r => [r.id, r]));
  const areaOf = r => recordById.get(r.projectId)?.values.subject || r.values.subject || (r.group === 'Matéria' ? r.title : '');
  const notes = state.pages.flatMap(p => p.blocks.filter(b => ['text','heading','list','link','check','attachment'].includes(b.kind)).map(b => ({...b, pageTitle:p.title})));
  const areas = new Set([...state.records.map(areaOf), ...notes.map(n => n.subject || '')]);
  const linkedFiles = new Set([...state.records.flatMap(r => (r.canvas?.nodes || []).map(n => n.file)), ...notes.map(n => n.file)]);
  const looseFiles = state.attachments.filter(f => !linkedFiles.has(f.id));
  if (looseFiles.length) areas.add('');
  const scopeType = scope.slice(0,2), key = scope.slice(2);
  const layouts = state.knowledgeLayouts || [];
  const archived = layouts.find(l=>l.scope===scope && (l.blocks.length||l.links.length));
  const active = scopeType === 'r:' ? recordById.get(key) : null;
  const inArea = scopeType === 'a:' && areas.has(key);
  if (!active && !inArea && !archived) scope = '';
  const title = active?.title || (inArea ? key || 'Sem assunto' : scope ? archived?.title || 'Mapa salvo' : 'Segundo Cérebro');
  const mapUrl = value => '/studio.html?space=brain' + (value ? '&scope=' + encodeURIComponent(value) : '');
  const studioUrl = (r, n) => '/studio.html?record=' + encodeURIComponent(r.id) + (n ? '&node=' + encodeURIComponent(n.id) : '');
  const refs = new Map(), nodes = [], edges = [];
  function add(id, label, title, detail, href, branch, action) {
    refs.set(id, {label,title,detail,href,branch,action});
    nodes.push({id,type:id==='hub'?'root':'reference',text:'',x:0,y:0});
    if (id !== 'hub') edges.push({a:'hub',b:id});
  }
  add('hub', active?.group || (inArea?'Assunto':'Conhecimento'), title, '', active && studioUrl(active), '', 'Editar no estúdio');
  const addRecord = r => add('r:'+r.id,r.group,r.title,r.status,studioUrl(r),mapUrl('r:'+r.id),'Editar no estúdio');
  const addFile = f => add('f:'+f.id,'Arquivo',f.name,f.status,'/#fonte/'+encodeURIComponent(f.id)+'/0','','Abrir fonte');
  if (active) {
    state.records.filter(r=>r.projectId===active.id).forEach(addRecord);
    for (const n of active.canvas?.nodes || []) {
      if (n.type==='text' && n.text.trim()) add('n:'+n.id,'Nota',n.text,'Texto da atividade',studioUrl(active,n),'','Editar nota');
      if (n.type==='file') { const f=state.attachments.find(f=>f.id===n.file); if(f && !refs.has('f:'+f.id)) addFile(f); }
    }
  } else if (inArea) {
    state.records.filter(r=>areaOf(r)===key && !recordById.has(r.projectId)).forEach(addRecord);
    notes.filter(b=>(b.subject || '')===key).forEach(b=>add('b:'+b.id,b.file?'Arquivo':'Nota',b.title||b.pageTitle,b.pageTitle,'/#fonte/'+encodeURIComponent(b.file||b.id)+'/0','','Abrir fonte'));
    if(!key) looseFiles.forEach(addFile);
  } else if(!scope) {
    for(const name of [...areas].sort((a,b)=>a.localeCompare(b,'pt-BR'))) {
      const count=state.records.filter(r=>areaOf(r)===name).length+notes.filter(n=>(n.subject||'')===name).length+(name?0:looseFiles.length);
      add('a:'+name,'Assunto',name||'Sem assunto',count+' itens',null,mapUrl('a:'+name));
    }
  }
  if(!scope) for (const l of layouts) {
    if(!l.scope || !(l.blocks.length||l.links.length))continue;
    const k=l.scope.slice(2);
    if(l.scope.startsWith('r:')?!recordById.has(k):!areas.has(k))add('saved:'+l.scope,'Mapa salvo',l.title||k,'Conteúdo do mapa',null,mapUrl(l.scope));
  }
  const items = nodes.slice(1);
  const cols = Math.ceil(items.length / 2);
  items.forEach((n,i)=>{n.x = i < cols ? 350 : -350; n.y=(i%cols-(Math.min(cols,items.length-(i<cols?0:cols))-1)/2)*170;});
  refs.get('hub').detail = items.length+' vínculos neste nível';
  const leftNodes = new Set(items.filter(n=>n.x<0).map(n=>n.id));
  for(const e of edges)if(leftNodes.has(e.b))[e.a,e.b]=[e.b,e.a];
  const baseEdges = edges.map(e=>({...e}));
  const saved = layouts.find(l=>l.scope===scope);
  const positions = new Map((saved?.positions||[]).map(n=>[n.id,n]));
  const omitted = new Set(saved?.omitted || []);
  const edgeKey=e=>JSON.stringify([e.a,e.b].sort());
  const hiddenEdges = new Set((saved?.cuts||[]).map(edgeKey));
  const visible = nodes.filter(n=>!omitted.has(n.id)).map(n=>{const p=positions.get(n.id);return p?{...n,x:p.x,y:p.y}:{...n};});
  const graph = {nodes:[...visible,...structuredClone(saved?.blocks || []).filter(n=>n.type!=='file'||state.attachments.some(f=>f.id===n.file))],edges:[]};
  const ids = new Set(graph.nodes.map(n=>n.id));
  graph.edges=[...edges.filter(e=>!hiddenEdges.has(edgeKey(e))), ...structuredClone(saved?.links||[])].filter(e=>ids.has(e.a)&&ids.has(e.b));
  const parent = active ? (active.projectId ? 'r:'+active.projectId : 'a:'+areaOf(active)) : '';
  function layout() {
    const present = new Set(graph.nodes.map(n=>n.id));
    const hasEdge=(list,e)=>list.some(p=>edgeKey(p)===edgeKey(e));
    return {scope,title, positions:graph.nodes.filter(n=>refs.has(n.id)).map(({id,x,y})=>({id,x,y})),
      omitted:nodes.filter(n=>!present.has(n.id)).map(n=>n.id), cuts:baseEdges.filter(e=>!hasEdge(graph.edges,e)),
      blocks:graph.nodes.filter(n=>!refs.has(n.id)), links:graph.edges.filter(e=>!hasEdge(baseEdges,e))};
  }
  function restoreReferences(){
    const visible=new Set(graph.nodes.map(n=>n.id));
    const links=new Set(graph.edges.map(edgeKey));
    for(const n of nodes)if(!visible.has(n.id))graph.nodes.push({...n});
    for(const e of baseEdges)if(!links.has(edgeKey(e)))graph.edges.push({...e});
  }
  return {scope,title,graph,refs,layout,saved,restoreReferences,parent:scope?mapUrl(parent):'/#home',create:'/studio.html?'+new URLSearchParams(active?.group==='Projeto'?{project:active.id,subject:areaOf(active)}:inArea?{subject:key}:{})};
}