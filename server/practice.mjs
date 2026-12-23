import {trails} from '../web/trails.js';
import {knowledgeMap} from '../web/knowledge.js';
import {requireValid} from './storage.mjs';

export function progress(db) {
  const completed=db.prepare('SELECT chapter FROM tutorial_success').all().map(row=>row.chapter);
  const trail=db.prepare('SELECT trail FROM tutorial_path WHERE id=1').get()?.trail;
  const active=db.prepare('SELECT chapter FROM tutorial_practice WHERE id=1').get()?.chapter;
  return {completed,trail,active:active||null};
}

function activate(db,id){
  if(!id)db.exec('DELETE FROM tutorial_practice');
  else db.prepare('INSERT OR REPLACE INTO tutorial_practice VALUES(1,?)').run(id);
}

export function selectPractice(db,p){
  const trail=trails.find(item=>item.id===p.trail);
  requireValid(!!trail && !('answer' in p),'Escolha uma trilha e pratique no espaço.');
  if(p.pause===true){
    if(progress(db).active===p.chapter)activate(db,null);
  }else if(p.chapter!==undefined){
    const step=trail.steps.indexOf(p.chapter);
    const {completed}=progress(db);
    requireValid(step>=0 && trail.steps.slice(0,step).every(id=>completed.includes(id)),'Conclua a missão anterior.');
    activate(db,p.chapter);
  }
  db.prepare('INSERT OR REPLACE INTO tutorial_path VALUES(1,?)').run(trail.id);
  return progress(db);
}

function added(before,after,test=()=>true){
  const ids=new Set(before.map(item=>item.id));
  return after.some(item=>!ids.has(item.id)&&test(item));
}
function connected(before,after){
  const key=e=>JSON.stringify([e.a,e.b].sort());
  for(const level of after.knowledgeLayouts||[]){
    if(!level.links.length)continue;
    const prev=before.knowledgeLayouts?.find(l=>l.scope===level.scope);
    const old=new Set((prev?.links||[]).map(key));
    if(!level.links.some(e=>!old.has(key(e))))continue;
    // Only count a user-created link between visible blocks, never generated branches.
    const map=knowledgeMap(after,level.scope);
    const visible=new Set(map.graph.nodes.map(n=>n.id));
    const manual=new Set(map.layout().links.map(key));
    if(level.links.some(e=>!old.has(key(e)) && visible.has(e.a)&&visible.has(e.b)&&manual.has(key(e))))return true;
  }
  return false;
}
const changes={
  inicio:(a,b)=>added(a.records,b.records,r=>r.group==='Tarefa'),
  rotina:(a,b)=>b.focusSession?.mode==='work' && b.focusSession.endsAt>Date.now() &&
    !(a.focusSession?.mode==='work' && a.focusSession.endsAt>Date.now()),
  paginas:(a,b)=>added(a.pages,b.pages)||b.pages.some(p=>added(a.pages.find(q=>q.id===p.id)?.blocks||[],p.blocks)),
  projetos:(a,b)=>added(a.records,b.records,r=>r.group==='Projeto'),
  estudio:(a,b)=>{
    const previous=new Map(a.records.map(r=>[r.id,r]));
    return b.records.some(r=>r.canvas?.nodes.some(n=>n.type==='text'&&n.text.trim() &&
      !previous.get(r.id)?.canvas?.nodes.some(old=>old.id===n.id&&old.text===n.text)));
  },
  calendario:(a,b)=>{
    const dates=new Map(a.records.map(r=>[r.id,r.date]));
    return b.records.some(r=>r.date&&r.date!==dates.get(r.id));
  },
  rede:connected,
  quadro:(a,b)=>added(a.cards,b.cards,c=>c.board==='free')
};

// Called only inside a transaction after the corresponding operation succeeded.
export function recognize(db,event,before,after){
  const id=db.prepare('SELECT chapter FROM tutorial_practice WHERE id=1').get()?.chapter;
  if(!id)return;
  if(event==='save' ? !changes[id]?.(before,after) : id!==event)return;
  const trail=trails.find(t=>t.steps.includes(id));
  const earned=db.prepare('INSERT OR IGNORE INTO tutorial_success(chapter) VALUES(?)').run(id).changes===1;
  const {completed}=progress(db);
  activate(db,trail.steps.find(step=>!completed.includes(step)));
  return {id,earned};
}
