import {randomBytes, randomUUID, scrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';

const derive = promisify(scrypt);
const digest = token => createHash('sha256').update(token).digest('hex');
const lifetime = 12 * 60 * 60 * 1000;
const fail = (status,message) => {throw Object.assign(new Error(message),{status});};

export function accessControl(db) {
  // Keep primary sessions compatible with existing installations. Other accounts have distinct sessions.
  db.exec(`CREATE TABLE IF NOT EXISTS local_owner (id INTEGER PRIMARY KEY CHECK(id=1), email TEXT NOT NULL, salt BLOB NOT NULL, secret BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS local_sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt BLOB NOT NULL, secret BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS account_sessions (token TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL)`);
  const owner = () => db.prepare('SELECT 1 FROM local_owner WHERE id=1').get();
  const lookup = email => db.prepare("SELECT 'primary' AS id,salt,secret FROM local_owner WHERE email=? UNION ALL SELECT id,salt,secret FROM accounts WHERE email=?").get(email,email);
  const cookieName = req => 'mobius_session_'+req.socket.localPort;
  const token = req => (req.headers.cookie||'').split(';').map(c=>c.trim()).find(c=>c.startsWith(cookieName(req)+'='))?.slice(cookieName(req).length+1);
  function identity(req) {
    const raw=token(req);
    if(!raw)return null;
    const hash=digest(raw), now=Date.now();
    return db.prepare("SELECT 'primary' AS id FROM local_sessions WHERE token=? AND expires>? UNION ALL SELECT account AS id FROM account_sessions WHERE token=? AND expires>?").get(hash,now,hash,now)?.id || null;
  }
  let attempts=[];
  async function enter(req,res,mode,input) {
    const email=typeof input?.email==='string'?input.email.trim().toLowerCase():'';
    const password=input?.password;
    if(email.length>254 || !/^[^\s@]+@[^\s@]+$/.test(email))fail(400,'Digite um endereço de e-mail, como nome@exemplo.com.');
    if(typeof password!=='string' || !password.length || password.length>512)fail(400,'Informe sua senha.');
    if(mode==='setup' && password.length<10)fail(400,'A senha deve ter pelo menos 10 caracteres.');
    attempts=attempts.filter(t=>t>Date.now()-60000);
    if(attempts.length>=10)fail(429,'Aguarde um minuto antes de tentar novamente.');
    attempts.push(Date.now());
    const account=lookup(email);
    const salt=mode==='login' && account ? account.salt : randomBytes(16);
    const secret=await derive(password,salt,64);
    const session=randomBytes(32).toString('hex'), hash=digest(session), expires=Date.now()+lifetime;
    db.exec('BEGIN IMMEDIATE');
    try {
      let id=account?.id;
      if(mode==='setup'){
        if(lookup(email))fail(409,'Este e-mail já tem uma conta. Use a opção Entrar.');
        if(owner()){
          id=randomUUID();
          db.prepare('INSERT INTO accounts VALUES(?,?,?,?)').run(id,email,salt,secret);
        }else{
          id='primary';
          db.prepare('INSERT INTO local_owner VALUES(1,?,?,?)').run(email,salt,secret);
        }
      }else if(!account || !timingSafeEqual(secret,account.secret))fail(401,'Não foi possível entrar com esses dados. Confira a senha ou escolha Criar conta se este for seu primeiro acesso.');
      db.prepare('DELETE FROM local_sessions WHERE expires<=?').run(Date.now());
      db.prepare('DELETE FROM account_sessions WHERE expires<=?').run(Date.now());
      if(id==='primary')db.prepare('INSERT INTO local_sessions VALUES(?,?)').run(hash,expires);
      else db.prepare('INSERT INTO account_sessions VALUES(?,?,?)').run(hash,id,expires);
      db.exec('COMMIT');
    }catch(err){db.exec('ROLLBACK');throw err;}
    attempts=[];
    res.setHeader('Set-Cookie',cookieName(req)+'='+session+'; Path=/; HttpOnly; SameSite=Strict');
  }
  function logout(req,res) {
    const hash=digest(token(req)||'');
    db.prepare('DELETE FROM local_sessions WHERE token=?').run(hash);
    db.prepare('DELETE FROM account_sessions WHERE token=?').run(hash);
    res.setHeader('Set-Cookie',cookieName(req)+'=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');
  }
  return {identity,configured:()=>!!owner(),enter,logout};
}
