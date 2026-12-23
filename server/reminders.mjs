import { finishSession } from '../web/study.js';
import { createHash } from 'node:crypto';
import { requireValid } from './storage.mjs';

function day(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

export function reminders(db, spaceFor, options = {}) {
  const key = options.key ?? process.env.RESEND_API_KEY;
  const from = options.from ?? process.env.MOBIUS_EMAIL_FROM;
  const deliver = options.request ?? fetch;
  db.exec(`CREATE TABLE IF NOT EXISTS mobi_mail(account TEXT PRIMARY KEY, deadlines INTEGER, goals INTEGER);
    CREATE TABLE IF NOT EXISTS mobi_deliveries(account TEXT, event TEXT, PRIMARY KEY(account,event))`);
  const opted = db.prepare('SELECT * FROM mobi_mail WHERE deadlines=1 OR goals=1');
  const sent = db.prepare('SELECT 1 FROM mobi_deliveries WHERE account=? AND event=?');
  const log = db.prepare('INSERT OR IGNORE INTO mobi_deliveries VALUES(?,?)');
  function settings(id) {
    const row = db.prepare('SELECT * FROM mobi_mail WHERE account=?').get(id);
    const owner = id === 'primary' ? db.prepare('SELECT email FROM local_owner WHERE id=1').get() : db.prepare('SELECT email FROM accounts WHERE id=?').get(id);
    return {deadlines:!!row?.deadlines, goals:!!row?.goals, email:owner?.email, configured:!!(key && from)};
  }
  function save(id, input) {
    requireValid(typeof input.deadlines==='boolean' && typeof input.goals==='boolean','Confira as preferências de e-mail.');
    db.prepare('INSERT OR REPLACE INTO mobi_mail VALUES(?,?,?)').run(id,+input.deadlines,+input.goals);
    return settings(id);
  }
  let running = false;
  async function tick(now = new Date()) {
    if (!key || !from || running) return;
    running = true;
    const today = day(now), next = new Date(now);
    next.setDate(next.getDate()+1);
    try {
      for (const {account} of opted.all()) {
        const prefs = settings(account);
        const {store}=spaceFor(account);
        const {state,rev}=store.read();
        if (prefs.goals && finishSession(state,now.getTime())) store.save(rev,state);
        const notices = [];
        if (prefs.deadlines) {
          for (const r of state.records.filter(r=>r.group==='Tarefa' && r.status!=='Concluído' && [today,day(next)].includes(r.date))) {
            notices.push({event:'prazo/'+r.id+'/'+r.date, subject:'Mobi · Lembrete de atividade', text:'Sua atividade “'+r.title+'” tem prazo em '+r.date.split('-').reverse().join('/')+'. Abra Atividades no MOBIUS para acompanhar.'});
          }
        }
        if (prefs.goals && state.studyDays?.[today]?.achieved) notices.push({event:'meta/'+today,subject:'Mobi · Meta de estudo alcançada',text:'Você completou a meta de estudo de hoje! Suas conquistas estão no Modo de estudo.'});
        for (const notice of notices) {
          if (sent.get(account,notice.event)) continue;
          const active = settings(account);
          if (!(notice.event.startsWith('prazo/') ? active.deadlines : active.goals)) continue;
          try {
            const response = await deliver('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
              headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':createHash('sha256').update(account+active.email+notice.event).digest('hex')},
              body:JSON.stringify({from,to:[active.email],subject:notice.subject,text:notice.text})});
            if (response.ok) log.run(account,notice.event);
            else break;
          } catch { break; }
        }
      }
    } finally { running = false; }
  }
  return {settings,save,tick};
}
