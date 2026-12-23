import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { createServer } from '../server.mjs';
import { writeZip, readZip } from '../server/archive.mjs';
import { Store } from '../server/storage.mjs';

async function app(t) {
  const store = new Store(':memory:');
  const server = createServer(store).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{ server.closeAllConnections(); await new Promise(r=>server.close(r)); store.close(); });
  const base = 'http://127.0.0.1:'+server.address().port;
  const setup=await fetch(base+'/api/auth/setup',{method:'POST',headers:{'X-Mobius':'local'},body:JSON.stringify({email:'teste@example.test',password:'senha-de-teste-local'})});
  assert.equal(setup.status,200);
  const cookie=setup.headers.get('set-cookie').split(';')[0];
  const get = route=>fetch(base+'/api/'+route,{headers:{Cookie:cookie}});
  const json = async(route,data={},headers={})=>fetch(base+'/api/'+route,{
    method:'POST', headers:{Cookie:cookie,'X-Mobius':'local','X-Revision':String(store.read().rev),...headers},
    body:Buffer.isBuffer(data) ? data : JSON.stringify({rev:store.read().rev,...data})});
  return {base,store,get,json};
}

function pdf(text) {
  const stream = text ? 'BT /F1 14 Tf 20 100 Td ('+text+') Tj ET' : '';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
  let body = '%PDF-1.4\n';
  const offsets = [];
  for (const [idx,obj] of objects.entries()) { offsets.push(body.length); body += (idx+1)+' 0 obj\n'+obj+'\nendobj\n'; }
  const start = body.length;
  body += 'xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return Buffer.from(body);
}

test('formatos locais, pesquisa, substituição, restauração e reversão de backup inválido', async t=>{
  const {get,json,store} = await app(t);
  const dir = await mkdtemp(join(tmpdir(),'mobius-api-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const docx = join(dir,'exemplo.docx');
  writeZip(docx,[['word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Lóbulos do cloroplasto</w:t></w:r></w:p></w:body></w:document>']]);
  const fixtures = [['notas.txt',Buffer.from('Linha inicial\nPteridófitas locais'),'pteridofitas','Linha 2'],
    ['artigo.docx',await readFile(docx),'cloroplasto','Parágrafo 1'],['folha.pdf',pdf('Esporangios maduros'),'maduros','Página 1']];
  const ids = [];
  for (const [name,data,term,loc] of fixtures) {
    const result = await (await json('import',data,{'X-Name':name})).json();
    const item = result.state?.attachments.at(-1);
    assert.equal(item?.status,'Pronto',JSON.stringify(item || result));
    ids.push(item.id);
    assert.equal((await (await json('search',{q:term})).json())[0].loc,loc);
  }
  for (const [bytes,status] of [[pdf(),'Requer OCR'],[Buffer.from('abc'),'Erro']]) {
    const result = await (await json('import',bytes,{'X-Name':'scan.pdf'})).json();
    assert.equal(result.state.attachments.at(-1).status,status);
  }
  const update = Buffer.from('Araucárias nativas');
  assert.equal((await json('import',update,{'X-Name':'notas.txt','X-Replace':ids[0]})).status,200);
  assert.deepEqual(await (await json('search',{q:'pteridofitas'})).json(),[]);
  const state = store.read().state;
  const backup = Buffer.from(await (await get('backup')).arrayBuffer());
  await json('reset',{blank:true});
  assert.deepEqual((await (await json('restore',backup)).json()).state,state);
  assert.deepEqual(Buffer.from(await (await get('file/'+ids[0])).arrayBuffer()),update);
  assert.equal((await (await json('search',{q:'araucarias'})).json())[0].owner,ids[0]);
  const before = store.read();
  const zip = readZip(backup);
  const broken = join(dir,'broken.zip');
  writeZip(broken,[...zip.entries.keys()].map(n=>[n,n==='files/'+ids[0] ? Buffer.from('alterado') : zip.get(n,8*1024*1024)]));
  assert.equal((await json('restore',await readFile(broken))).status,400);
  assert.deepEqual(store.read(),before);
  assert.deepEqual(Buffer.from(await (await get('file/'+ids[0])).arrayBuffer()),update);
});

test('decisões atômicas, conflitos e restrições de origem', async t=>{
  const {get,json,store,base} = await app(t);
  const plan = async action=>(await (await json('propose',{action,title:'Estudo de campo',dest:'home',date:'2030-01-01'})).json()).id;
  const decide = async(id,approve)=>json('decision',{id,approve});
  const id = await plan('task');
  assert.equal((await decide(id,true)).status,200);
  const cur = store.read();
  assert.equal(cur.state.cards.at(-1).record,cur.state.records.at(-1).id);
  await decide(id,true);
  assert.deepEqual(store.read(),cur);
  const rejected = await plan('page');
  await decide(rejected,false); await decide(rejected,true);
  assert.deepEqual(store.read(),cur);
  const stale = await plan('page');
  await json('save',{state:cur.state});
  assert.equal((await decide(stale,true)).status,409);
  const bad = await json('save',{state:cur.state},{Origin:'http://outro.local'});
  assert.equal(bad.status,403);
  assert.equal(await new Promise((resolve,reject)=>request(base+'/api/state',{headers:{Host:'outro.local'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject).end()),403);
  assert.equal((await get('templates')).status,200);
  assert.match((await (await json('ask',{q:'zzxx34792'})).json()).text,/insuficiente/);
});
