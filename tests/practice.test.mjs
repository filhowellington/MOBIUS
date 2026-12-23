import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Store} from '../server/storage.mjs';
import {createServer} from '../server.mjs';
import {workspace} from '../server/seed.mjs';
import {trails} from '../web/trails.js';

test('13 missões práticas exigem uma ação efetiva e não duplicam XP',async t=>{
  const store=new Store(':memory:');
  const server=createServer(store).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));store.close();});
  const base='http://127.0.0.1:'+server.address().port+'/api/';
  const headers={'X-Mobius':'local'};
  async function post(route,data,extra={}){
    return fetch(base+route,{method:'POST',headers:{...headers,...extra},body:typeof data==='string'?data:JSON.stringify(data)});
  }
  const setup=await post('auth/setup',{email:'pratica@example.test',password:'senha-local-de-teste'});
  headers.Cookie=setup.headers.get('set-cookie').split(';')[0];
  const get=async route=>(await fetch(base+route,{headers})).json();
  const select=(trail,chapter)=>post('tutorial/trail',{trail,chapter});
  const save=async change=>{
    const current=await get('state');
    change(current.state);
    return post('save',current);
  };
  async function expectAward(response,id){
    if(!response.ok)assert.fail(id+' '+await response.text());
    assert.equal(response.headers.get('X-Mobius-Practice'),id);
    assert.equal(response.headers.get('X-Mobius-XP'),'1');
  }
  const task={...workspace().records[0],id:'tarefa-teste',date:''};
  delete task.projectId;
  assert.equal((await select('inicio','rotina')).status,400);
  assert.equal((await post('tutorial/trail',{trail:'inicio',chapter:'inicio',answer:1})).status,400);
  await select('inicio','inicio');
  await post('reset',{rev:(await get('state')).rev,blank:false});
  assert.equal((await save(()=>{})).headers.has('X-Mobius-Practice'),false);
  assert.equal((await save(s=>s.records.push({...task,title:''}))).status,400);
  assert.deepEqual((await get('tutorial')).completed,[]);
  await expectAward(await save(s=>s.records.push(task)),'inicio');
  await select('inicio','inicio');
  const replay=await save(s=>s.records.push({...task,id:'outra-tarefa'}));
  assert.equal(replay.headers.get('X-Mobius-XP'),'0');
  await expectAward(await save(s=>s.focusSession={mode:'work',remaining:1500,endsAt:Date.now()+1500000}),'rotina');
  await expectAward(await save(s=>s.pages.push({...s.pages[0],id:'nova',blocks:[]})),'paginas');
  await select('planejar','projetos');
  await expectAward(await save(s=>s.records.push({...task,id:'novo-projeto',group:'Projeto'})),'projetos');
  await expectAward(await save(s=>s.records.at(-1).canvas={
    nodes:[{id:'raiz',type:'root',x:0,y:0,text:''},{id:'nota',type:'text',x:120,y:0,text:'Texto novo'}],edges:[]
  }),'estudio');
  await expectAward(await save(s=>s.records.at(-1).date='2027-01-01'),'calendario');
  await select('conectar','rede');
  await save(s=>s.knowledgeLayouts=[{scope:'',blocks:[{type:'text',id:'anotacao',text:'Memo',x:0,y:40}],links:[],positions:[],omitted:[],cuts:[]}]);
  assert.equal((await get('tutorial')).active,'rede');
  await expectAward(await save(s=>s.knowledgeLayouts[0].links.push({a:'hub',b:'anotacao'})),'rede');
  await expectAward(await save(s=>s.cards.push({id:'cartao',board:'free',text:'Lembrar',x:50,y:50,page:null,record:null})),'quadro');
  const rev=(await get('state')).rev;
  await expectAward(await post('import','MarcadorTeste de pesquisa',{'X-Revision':String(rev),'X-Name':'teste.txt'}),'fontes');
  const zip=await fetch(base+'backup',{headers});
  assert.equal(zip.status,200);
  await zip.arrayBuffer();
  for(let i=0;i<20&&(await get('tutorial')).active;i++)await new Promise(r=>setTimeout(r,20));
  assert.equal((await get('tutorial')).active,null);
  await select('ia','conectar-ia');
  const proposal=await post('propose',{rev:(await get('state')).rev,action:'task',title:'Revisar',dest:'home'});
  await expectAward(proposal,'conectar-ia');
  const {id}=await proposal.json();
  await post('ask',{q:'inexistenteXYZ'});
  assert.equal((await get('tutorial')).active,'consultar-ia');
  await expectAward(await post('ask',{q:'MarcadorTeste'}),'consultar-ia');
  await expectAward(await post('decision',{id,approve:false}),'propostas');
  const progress=await get('tutorial');
  assert.equal(progress.active,null);
  assert.deepEqual(new Set(progress.completed),new Set(trails.flatMap(t=>t.steps)));
});
