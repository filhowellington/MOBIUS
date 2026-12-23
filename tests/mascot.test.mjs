import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Store,validate} from '../server/storage.mjs';
import {defaults} from '../web/mascot-options.js';
import {applyStudyPlan,defaultProfile} from '../web/study.js';

test('espaços antigos, escolha do Mobi e troca de ciclo preservam o visual',t=>{
  const store=new Store(':memory:',true);
  t.after(()=>store.close());
  const {rev,state}=store.read();
  assert.ok(validate(state));
  state.mascot={...defaults,animal:'bear',extra:'cap'};
  store.save(rev,state);
  const loaded=store.read().state;
  applyStudyPlan(loaded,{...defaultProfile,pose:3},true);
  assert.deepEqual(loaded.mascot,state.mascot);
  for(const bad of [null,[],{...defaults,animal:'other'},{...defaults,fur:'red'},{...defaults,extra:'unknown'}])
    assert.throws(()=>validate({...loaded,mascot:bad}),/Personalização/);
});
