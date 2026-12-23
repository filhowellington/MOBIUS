import test from 'node:test';
import assert from 'node:assert/strict';
import {Store} from '../server/storage.mjs';
import {accessControl} from '../server/access.mjs';
import {reminders} from '../server/reminders.mjs';
import {createProvider} from '../server/provider.mjs';
import {defaultProfile, finishSession, profile, suggestedPause, applyStudyPlan, nextFocus} from '../web/study.js';

test('somente sessões de foco concluídas contam, inclusive após reabrir o espaço',()=>{
  const state={studyProfile:{...defaultProfile,goal:1},focusSession:{mode:'work',endsAt:100,remaining:10}};
  assert.equal(finishSession(state,99),false);
  assert.equal(finishSession(state,101),true);
  assert.equal(finishSession(state,102),false);
  state.focusSession={mode:'break',endsAt:105,remaining:5};
  finishSession(state,106);
  assert.deepEqual(Object.values(state.studyDays),[{sessions:1,achieved:true}]);
});

test('lembretes exigem adesão, usam o destinatário da conta e deduplicam após o envio',async t=>{
  const store=new Store(':memory:');
  t.after(()=>store.close());
  accessControl(store.db);
  store.db.prepare('INSERT INTO local_owner VALUES(1,?,?,?)').run('conta@example.org',Buffer.alloc(1),Buffer.alloc(1));
  const now=new Date(2026,0,3,12);
  const {state,rev}=store.read();
  state.records=state.records.map(r=>({...r,date:r.id==='t1'?'2026-01-04':'',status:'A fazer'}));
  state.studyProfile={...defaultProfile,goal:1};
  state.focusSession={mode:'work',endsAt:now.getTime()-1000,remaining:10};
  store.save(rev,state);
  const calls=[];
  const service=reminders(store.db,()=>({store}),{key:'teste',from:'mobi@example.org',request:async(url,options)=>{calls.push(JSON.parse(options.body));return Response.json({id:'teste'});}});
  await service.tick(now);assert.equal(calls.length,0);
  service.save('primary',{deadlines:true,goals:true});
  await service.tick(now);await service.tick(now);
  assert.equal(calls.length,2);
  assert.ok(calls.every(m=>m.to[0]==='conta@example.org'));
  service.save('primary',{deadlines:false,goals:false});
  assert.equal(service.settings('primary').goals,false);
});

test('troca rejeitada preserva a conexão anterior e Anthropic usa a API Messages',async()=>{
  const calls=[];
  const provider=createProvider(async(url,options)=>{
    calls.push({url,options});
    return options.headers['x-api-key'] ? Response.json({content:[{type:'text',text:'OK'}]}) : new Response('',{status:403});
  });
  await provider.configure({provider:'Anthropic',model:'modelo',key:'chave-de-teste'});
  assert.equal(calls[0].url,'https://api.anthropic.com/v1/messages');
  await assert.rejects(provider.configure({provider:'Personalizado',base:'https://ia.example/v1/',model:'outro',key:'chave-de-teste'}),/recusou/);
  assert.equal(calls[1].url,'https://ia.example/v1/chat/completions');
  assert.equal(provider.status().provider,'Anthropic');
});

test('sugestão e escolhas por ciclo respeitam o padrão e preservam uma sessão em curso',()=>{
  assert.deepEqual([1,25,45,50,180].map(suggestedPause),[1,5,9,10,30]);
  const state={};
  applyStudyPlan(state,{...defaultProfile,work:40,pause:8,method:'custom'},true);
  applyStudyPlan(state,{...profile(state),work:55,pause:0},false);
  assert.equal(profile(structuredClone(state)).pause,0);
  assert.equal(state.studyProfile.pause,8);
  nextFocus(state,true,100);
  assert.equal(state.focusSession.remaining,2400);
  assert.equal(profile(state).pause,8);
  state.focusSession.endsAt=Date.now()+2400000;
  const deadline=state.focusSession.endsAt;
  applyStudyPlan(state,{...profile(state),pause:7,pose:4},false);
  assert.equal(state.focusSession.endsAt,deadline);
  nextFocus(state,false);
  assert.equal(profile(state).pose,4);
  assert.equal(state.focusSession.endsAt,0);
});
