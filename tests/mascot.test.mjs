import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Store,validate} from '../server/storage.mjs';
import {creditTasks,equip,wallet} from '../server/rewards.mjs';
import {defaults,normalize,catalog} from '../web/mascot-options.js';
import {applyStudyPlan,defaultProfile} from '../web/study.js';

test('espaços antigos, escolha do Mobi e troca de ciclo preservam o visual',t=>{
  const store=new Store(':memory:',true);
  t.after(()=>store.close());
  const {rev,state}=store.read();
  assert.ok(validate(state));
  state.mascot={animal:'bear',fur:'rose',hood:'mint',extra:'cap'};
  store.save(rev,state);
  const loaded=store.read().state;
  applyStudyPlan(loaded,{...defaultProfile,pose:3},true);
  assert.deepEqual(loaded.mascot,state.mascot);
  assert.deepEqual(normalize(loaded.mascot),{...defaults,hood:'mint',extra:'cap',outfit:'hoodie'});
  for(const bad of [null,[],{...defaults,animal:'other'},{...defaults,fur:'red'},{...defaults,extra:'unknown'}])
    assert.throws(()=>validate({...loaded,mascot:bad}),/Personalização/);
});

test('tarefas e trilhas geram XP e gemas por conta uma única vez',t=>{
  const store=new Store(':memory:',true),other=new Store(':memory:',true);
  t.after(()=>{store.close();other.close()});
  const db=store.db;
  const task={id:'a',group:'Tarefa',status:'Concluído'};
  assert.equal(creditTasks(db,[],[{...task,group:'Projeto'}]),0);
  assert.equal(creditTasks(db,[],[task]),1);
  assert.equal(creditTasks(db,[{...task,status:'Em curso'}],[task]),0);
  db.prepare('INSERT INTO tutorial_success VALUES(?)').run('inicio');
  assert.deepEqual(wallet(db),{xp:15,gems:3,missions:1,tasks:1,owned:[]});
  assert.equal(wallet(other.db).xp,0);
  const buy=(sku,confirm=true)=>store.transaction(()=>equip(store,store.read(),{sku,buy:confirm}));
  assert.throws(()=>buy('grad'),/XP/);
  assert.throws(()=>buy('chef',false),/Confirme/);
  assert.throws(()=>buy('foo'),/desconhecido/);
  buy('chef');
  buy('plain');
  buy('chef');
  buy('stars');
  assert.throws(()=>buy('scarf'),/gemas/);
  assert.deepEqual(wallet(db),{xp:15,gems:0,missions:1,tasks:1,owned:['chef','stars']});
  const {rev,state}=store.read();
  assert.equal(state.mascot.animal,'robot');
  state.mascot.outfit='gold';
  assert.throws(()=>store.save(rev,state),/lojinha/);
  assert.equal(store.save(rev,state,true).state.mascot.outfit,'classic');
  assert.equal(new Set(catalog.map(i=>i.id)).size,catalog.length);
});

test('uma falha de gravação não consome gemas',t=>{
  const store=new Store(':memory:',true);
  t.after(()=>store.close());
  store.db.prepare('INSERT INTO tutorial_success VALUES(?)').run('inicio');
  const cur=store.read();
  cur.rev--;
  assert.throws(()=>store.transaction(()=>equip(store,cur,{sku:'chef',buy:true})),/Outra janela/);
  assert.deepEqual(wallet(store.db).owned,[]);
  assert.equal(wallet(store.db).gems,2);
});
