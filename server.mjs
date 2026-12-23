import { accessControl } from './server/access.mjs';
import http from 'node:http';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { basename, extname, join, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { Store, Conflict, MAX_FILE, MAX_BACKUP, requireValid } from './server/storage.mjs';
import { uid, workspace } from './server/seed.mjs';
import { extract } from './server/documents.mjs';
import { answer, interpret, planChange, decide } from './server/assistant.mjs';
import { backup, restore } from './server/archive.mjs';
import {wallet,creditTasks,equip} from './server/rewards.mjs';
import {progress,selectPractice,recognize} from './server/practice.mjs';

const web = fileURLToPath(new URL('./web', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'};

const publicPages = [
  {path:'/apresentacao', file:'welcome.html', label:'Início', page:'welcomePage', icon:'M3 10 12 3l9 7v10h-6v-6H9v6H3z'},
  {path:'/explorar', file:'explore.html', label:'Explorar', page:'explorePage', icon:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'},
  {path:'/perguntas', file:'questions.html', label:'Perguntas', page:'questionsPage', icon:'M3 4h18v13H9l-6 4z M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3 M12 15v1'},
  {path:'/saiba-mais', file:'about.html', label:'Saiba mais', page:'aboutPage', icon:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Zm9 1v14'}
];
async function publicPage(res,current) {
  const [layout,content]=await Promise.all([readFile(join(web,'public-layout.html'),'utf8'),readFile(join(web,current.file),'utf8')]);
  const [hero,body='']=content.split('<!-- body -->');
  const links = mobile => publicPages.map(item => {
    const active = item === current ? ' aria-current="page"' : '';
    const icon = mobile ? `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${item.icon}"/></svg>` : '';
    return `<a href="${item.path}"${active}>${icon}<span>${item.label}</span></a>`;
  }).join('');
  const about = current.page === 'aboutPage';
  const slots={hero,body,desktopLinks:links(false),mobileLinks:links(true),page:current.page,title:current.page==='welcomePage'?'MOBIUS · Espaço pessoal':current.label+' · MOBIUS',theme:'#09090b',logo:about?'mobius-logo-branco.svg':'mobius-logo.svg'};
  return send(res,200,Buffer.from(layout.replace(/\{\{(\w+)\}\}/g,(_,name)=>slots[name])),mime['.html']);
}

function send(res, status, value, type='application/json; charset=utf-8', headers={}) {
  const body = Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value));
  res.writeHead(status, {'Content-Type':type,'Content-Length':body.length,...headers});
  res.end(body);
}

// Browsers can request just the bytes they need when the viewer seeks.
const films=new Map([
  ['/media/mobius.mp4','mobius.mp4'],
  ['/media/mobius-vertical.mp4','mobius-vertical.mp4']
]);
async function serveFilm(req,res,name) {
  const file=join(web,'media',name);
  const {size}=await stat(file);
  const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
  const range=req.method==='GET' && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
  let start=0,end=size-1;
  if(range){
    start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
    if(range[1] && range[2])end=Math.min(end,Number(range[2]));
    if(start>end){
      res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});
      return res.end();
    }
    headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1});
  if(req.method==='HEAD')return res.end();
  try{await pipeline(createReadStream(file,{start,end}),res)}
  catch(err){if(err.code!=='ERR_STREAM_PREMATURE_CLOSE')throw err}
}

function limitBody(max) {
  let count = 0;
  return new Transform({ transform(chunk, encoding, next) {
    count += chunk.length;
    if (count > max) next(Object.assign(new Error('Envio muito grande.'),{status:413}));
    else next(null,chunk);
  }});
}

async function body(req, max) {
  requireValid(Number(req.headers['content-length'] || 0) <= max, 'Envio muito grande.');
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    requireValid(size <= max, 'Envio muito grande.');
    parts.push(part);
  }
  return Buffer.concat(parts, size);
}

function revised(cur, rev) {
  if (rev !== cur.rev) throw new Conflict('O espaço mudou em outra janela. Reabra a edição.');
}

function change(store, route, p, attachment, raw, replace, restoredFile, practice) {
  const cur = store.read(), state = cur.state;
  if (route === 'decision') {
    const pending=store.db.prepare("SELECT 1 FROM proposals WHERE id=? AND status='pendente'").get(p.id);
    const result=decide(store,p,cur);
    if(pending) practice('propostas');
    return result;
  }
  revised(cur,p.rev);
  switch (route) {
    case 'shop': return equip(store,cur,p);
    case 'save': {
      const previous = new Map(state.attachments.map(a=>[a.id,a]));
      requireValid(p.state?.attachments?.every(a=>isDeepStrictEqual(a, previous.get(a.id))), 'Use a importação para alterar fontes.');
      const result=store.save(cur.rev,p.state);
      practice('save',state,result.state);
      return result;
    }
    case 'reset':
      requireValid(typeof p.blank === 'boolean', 'Escolha um espaço em branco ou de exemplo.');
      store.db.exec('DELETE FROM proposals');
      return store.save(cur.rev,{...workspace(p.blank),...(state.mascot?{mascot:state.mascot}:{})});
    case 'import': {
      if (replace) {
        const index = state.attachments.findIndex(a=>a.id===replace);
        requireValid(index >= 0, 'Fonte ausente.');
        attachment.id = replace;
        state.attachments[index] = attachment;
      } else { state.attachments.push(attachment); practice('fontes'); }
      store.db.prepare('INSERT OR REPLACE INTO originals VALUES(?,?)').run(attachment.id,raw);
      return store.save(cur.rev,state);
    }
    case 'restore': return restore(store, cur.rev, restoredFile);
    case 'propose': {
      const plan = planChange(state, p), id = uid();
      store.db.prepare('INSERT INTO proposals VALUES(?,?,?,?)').run(id,cur.rev,JSON.stringify(plan),'pendente');
      return {id,summary:plan.summary};
    }
    default: throw Object.assign(new Error('Operação desconhecida.'), {status:404});
  }
}

import { reminders } from './server/reminders.mjs';
import { createProvider } from './server/provider.mjs';
export function createServer(primary, primaryProvider=createProvider()) {
  const access=accessControl(primary.db);
  const spaces=new Map([['primary',{store:primary,provider:primaryProvider}]]);
  const dbFile=primary.db.prepare('PRAGMA database_list').all().find(row=>row.name==='main').file;
  function spaceFor(id){
    if(!spaces.has(id)){
      const path=dbFile ? join(dbFile+'.accounts',id+'.sqlite3') : ':memory:';
      spaces.set(id,{store:new Store(path,true),provider:createProvider()});
    }
    return spaces.get(id);
  }
  const mail=reminders(primary.db,spaceFor);
  const ticker=setInterval(()=>mail.tick().catch(()=>console.warn("Não foi possível consultar os lembretes.")),60000);
  ticker.unref();
  const server=http.createServer(async (req,res) => {
    let temp;
    try {
      const port = req.socket.localPort;
      const allowed = port === 80 ? ['127.0.0.1','localhost','127.0.0.1:80','localhost:80'] : ['127.0.0.1:'+port,'localhost:'+port];
      res.setHeader('Cache-Control','no-store');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
      if (!allowed.includes(req.headers.host?.toLowerCase())) return send(res,403,{error:'Use o endereço local do MOBIUS.'});
      const path = new URL(req.url,'http://localhost').pathname;
      let route = path.startsWith('/api/') ? path.slice(5) : null;
      if(films.has(path) && (req.method==='GET'||req.method==='HEAD'))return await serveFilm(req,res,films.get(path));
      const id=access.identity(req);
      if(id)res.setHeader('X-Mobius-Workspace',id);
      if(req.headers['x-mobius-workspace'] && req.headers['x-mobius-workspace']!==id)return send(res,401,{error:'A conta ativa mudou. Reabra o espaço.'});
      const isAuth=['auth/setup','auth/login','auth/logout'].includes(route);
      if(req.method==='GET' && route==='auth/status')return send(res,200,{configured:access.configured(),signedIn:!!id});
      if(req.method==='POST' && (req.headers['x-mobius'] !== 'local' || (req.headers.origin && req.headers.origin !== 'http://'+req.headers.host)))return send(res,403,{error:'Origem inválida.'});
      if(req.method==='POST' && isAuth){
        if(route==='auth/logout'){ if(id)spaces.get(id)?.provider.configure({disconnect:true}); access.logout(req,res); }
        else await access.enter(req,res,route.split('/')[1],JSON.parse((await body(req,8192)).toString('utf8')));
        return send(res,200,{ok:true});
      }
      if(route!==null && !id)return send(res,401,{error:'Entre para abrir o espaço.'});
      const {store,provider}=id && route!==null ? spaceFor(id) : {};
      // Emit the result only on a successful response. Transaction failures roll back XP.
      function practice(event,before,after){
        if(event==='save'){
          const tasks=creditTasks(store.db,before.records,after.records);
          if(tasks)res.setHeader('X-Mobius-Tasks',String(tasks));
        }
        const award=recognize(store.db,event,before,after);
        if(award){
          res.setHeader('X-Mobius-Practice',award.id);
          res.setHeader('X-Mobius-XP',award.earned?'1':'0');
        }
      }
      if (req.method === 'GET') {
        const page = path==='/' && !id ? publicPages[0] : publicPages.find(item=>path===item.path || path==='/'+item.file);
        if(page)return await publicPage(res,page);
        if(['/','/index.html','/studio.html'].includes(path) && !id)return send(res,200,await readFile(join(web,'login.html')),mime['.html']);
        if(route==='shop')return send(res,200,wallet(store.db));
        if (route === 'tutorial') {
          const guide=store.db.prepare('SELECT chapter,status FROM tutorial_progress WHERE id=1').get() || {chapter:'inicio',status:'new'};
          return send(res,200,{...guide,...progress(store.db),xp:wallet(store.db).xp});
        }
        if (route === 'state') return send(res,200,store.read());
        if (route === 'templates') return send(res,200,workspace().pages.slice(0,3));
        if (route === 'reminders') return send(res,200,mail.settings(id));
        if (route === 'model') return send(res,200,provider.status());
        if (route === 'backup') {
          temp = await mkdtemp(join(tmpdir(),'mobius-backup-'));
          const file = join(temp,'backup.zip');
          backup(store,file);
          res.writeHead(200,{'Content-Type':'application/zip','Content-Length':(await stat(file)).size,'Content-Disposition':'attachment; filename="mobius-backup.zip"'});
          await pipeline(createReadStream(file),res);
          store.transaction(db=>recognize(db,'backup'));
          return;
        }
        if (route?.startsWith('file/')) {
          const id = route.slice(5);
          const a = store.read().state.attachments.find(a=>a.id===id);
          if (a) return send(res,200,Buffer.from(store.db.prepare('SELECT data FROM originals WHERE id=?').get(id).data),'application/octet-stream',
            {'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(a.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))});
        }
        if (route !== null) return send(res,404,{error:'Recurso ausente.'});
        const relative = decodeURIComponent(path.slice(1)) || 'index.html';
        if (/[\\:\0]/.test(relative)) return send(res,404,{error:'Arquivo ausente.'});
        const file = resolve(web,relative);
        if (!file.startsWith(web+sep) || !(await stat(file)).isFile()) return send(res,404,{error:'Arquivo ausente.'});
        return send(res,200,await readFile(file),mime[extname(file)] || 'application/octet-stream');
      }
      if (req.method !== 'POST' || route === null) return send(res,405,{error:'Método indisponível.'});
      let p, attachment, raw, restoredFile;
      if (route === 'restore' || route === 'import') {
        p = {rev:Number(req.headers['x-revision'])};
        revised(store.read(),p.rev);
        if (route === 'import') {
          const name = basename(decodeURIComponent(req.headers['x-name'] || '').replaceAll('\\','/'));
          raw = await body(req,MAX_FILE);
          attachment = await extract(name, raw);
        } else {
          temp = await mkdtemp(join(tmpdir(),'mobius-restore-'));
          restoredFile = join(temp,'restore.zip');
          await pipeline(req,limitBody(0xffffffff),createWriteStream(restoredFile,{flags:'wx'}));
        }
      } else {
        p = JSON.parse((await body(req,MAX_BACKUP)).toString('utf8'));
        requireValid(p && typeof p === 'object', 'Dados inválidos.');
        if (route === 'tutorial/trail') return send(res,200,store.transaction(db=>selectPractice(db,p)));
        if (route === 'tutorial') {
          requireValid(['active','later','done'].includes(p.status) && typeof p.chapter === 'string' && /^[a-z-]{1,40}$/.test(p.chapter), 'Etapa do tutorial inválida.');
          store.db.prepare('INSERT INTO tutorial_progress VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET chapter=excluded.chapter,status=excluded.status').run(p.chapter,p.status);
          return send(res,200,{ok:true});
        }
        if (route === 'search') return send(res,200,store.search(p.q));
        if (route === 'reminders') return send(res,200,mail.save(id,p));
        if (route === 'provider') {
          const model=await provider.configure(p);
          if(model.ready)store.transaction(()=>practice('conectar-ia'));
          return send(res,200,model);
        }
        if (route === 'ask') {
          const reply=await answer(store,p.q,provider,p.mode,p.history);
          if(reply.hits?.length)store.transaction(()=>practice('consultar-ia'));
          if(p.mode==='chat' && reply.text)store.transaction(()=>practice('conectar-ia'));
          return send(res,200,reply);
        }
        if (route === 'interpret') { p = await interpret(store.read(),p,provider); route = 'propose'; }
      }
      const result = store.transaction(()=>{
        const data=change(store,route,p,attachment,raw,req.headers['x-replace'],restoredFile,practice);
        if(route==='propose')practice('conectar-ia');
        return data;
      });
      return send(res,200,result);
    } catch (err) {
      if (res.destroyed || res.headersSent) return;
      const status = err.status || (err.code === 'ENOENT' ? 404 :
        err instanceof SyntaxError || err instanceof TypeError || err instanceof URIError || err instanceof RangeError ? 400 : 500);
      if (status === 500) console.error(err.message);
      send(res,status,{error:status===500 ? 'Falha ao processar a solicitação local.' : err.message});
    } finally {
      if (temp) await rm(temp,{recursive:true,force:true}).catch(()=>{});
    }
  });
  server.on('close',()=>{clearInterval(ticker);for(const [id,space] of spaces)if(id!=='primary')space.store.close();});
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const {values} = parseArgs({options:{data:{type:'string'},port:{type:'string',default:'8765'},open:{type:'boolean'},blank:{type:'boolean'}}});
  const port = Number(values.port);
  requireValid(Number.isInteger(port) && port >= 0 && port <= 65535, 'Porta inválida.');
  const store = new Store(values.data || join(process.env.LOCALAPPDATA || homedir(),'MOBIUS','workspace.sqlite3'), values.blank);
  const server = createServer(store);
  server.on('close',()=>store.close());
  server.on('error',err=>{ console.error(err.code === 'EADDRINUSE' ? 'Porta ocupada. Feche a outra janela do servidor ou use --port.' : err.message); store.close(); process.exitCode = 1; });
  server.listen(port,'127.0.0.1',()=>{
    const address='http://127.0.0.1:'+server.address().port;
    console.log('MOBIUS · '+address);
    if (values.open) {
      const opener = process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
      const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler',address] : [address];
      const child = spawn(opener,args,{detached:true,stdio:'ignore',windowsHide:true});
      child.on('error',()=>console.log('Abra o endereço acima no navegador.'));
      child.unref();
    }
  });
  process.once('SIGINT',()=>server.close());
  process.once('SIGTERM',()=>server.close());
}
