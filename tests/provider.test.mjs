import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from '../server.mjs';
import {createProvider} from '../server/provider.mjs';
import {Store} from '../server/storage.mjs';

test('conexão privada com o provedor, histórico, erros e desconexão',async t=>{
  const calls=[];
  let code=200;
  const fake=createProvider(async(url,options)=>{
    calls.push({url,options});
    return new Response(JSON.stringify({choices:[{message:{content:'Resposta de teste'}}]}),{status:code});
  });
  const store=new Store(':memory:'), server=createServer(store,fake).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));store.close();});
  const base='http://127.0.0.1:'+server.address().port+'/api/';
  let cookie='';
  const post=(route,data)=>fetch(base+route,{method:'POST',headers:{'X-Mobius':'local',Cookie:cookie},body:JSON.stringify(data)});
  const config={provider:'OpenRouter',model:'teste/modelo',key:'somente-teste-12345'};
  assert.equal((await post('provider',config)).status,401);
  cookie=(await post('auth/setup',{email:'teste@example.com',password:'teste-apenas-12345'})).headers.get('set-cookie').split(';')[0];
  assert.equal((await post('provider',{...config,provider:'http://localhost'})).status,400);
  const saved=await (await post('provider',config)).json();
  assert.equal(saved.ready,true);assert.ok(!JSON.stringify(saved).includes(config.key));
  assert.equal(calls.length,1);
  const history=[{role:'user',content:'Antes'},{role:'assistant',content:'Entendido'}];
  assert.equal((await (await post('ask',{mode:'chat',q:'Continue',history})).json()).text,'Resposta de teste');
  assert.equal(calls.length,2);assert.equal(calls[0].url,'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[0].options.headers.Authorization,'Bearer '+config.key);
  const body=JSON.parse(calls[1].options.body);assert.equal(body.model,config.model);
  assert.deepEqual(body.messages.slice(1),[...history,{role:'user',content:'Continue'}]);
  code=401;
  assert.match((await (await post('ask',{mode:'chat',q:'teste'})).json()).error,/chave/);
  await post('auth/logout',{});
  assert.equal(fake.status().ready,false);
});
