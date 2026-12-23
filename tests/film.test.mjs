import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from '../server.mjs';
import {Store} from '../server/storage.mjs';

for(const name of ['mobius.mp4','mobius-vertical.mp4'])
test(name+' permite reprodução parcial e retorno ao início',async t=>{
  const db=new Store(':memory:',false);
  const app=createServer(db).listen(0,'127.0.0.1');
  t.after(()=>{app.close();db.close()});
  await once(app,'listening');
  const base='http://127.0.0.1:'+app.address().port;
  const page=await (await fetch(base+'/apresentacao')).text();
  assert.match(page,/Assistir ao filme/);
  const url=base+'/media/'+name;
  const meta=await fetch(url,{method:'HEAD'});
  assert.equal(meta.status,200);
  assert.equal(meta.headers.get('content-type'),'video/mp4');
  const length=Number(meta.headers.get('content-length'));
  assert.ok(length>1000);
  const part=range=>fetch(url,{headers:{Range:'bytes='+range}});
  const suffix=await part('-100');
  assert.equal(suffix.status,206);
  assert.equal((await suffix.arrayBuffer()).byteLength,100);
  const first=await part('0-7');
  assert.equal(first.status,206);
  assert.equal(first.headers.get('content-range'),'bytes 0-7/'+length);
  assert.equal(Buffer.from(await first.arrayBuffer()).toString('ascii',4),'ftyp');
  assert.equal((await part(length+'-')).status,416);
});
