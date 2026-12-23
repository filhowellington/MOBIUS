import {catalog,colors,normalize,defaults,xpPerTask,xpPerGem} from '../web/mascot-options.js';
import {xpPerMission} from '../web/trails.js';

export function initRewards(db,state){
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reward_tasks'").get())return;
  db.exec('CREATE TABLE reward_tasks(id TEXT PRIMARY KEY); CREATE TABLE reward_items(id TEXT PRIMARY KEY, price INTEGER NOT NULL CHECK(price>=0))');
  creditTasks(db,[],state.records.filter(r=>r.id!=='t3'));
}

const finished=r=>r.group==='Tarefa' && r.status==='Concluído';
export function creditTasks(db,before,after){
  const done=new Set(before.filter(finished).map(r=>r.id));
  const add=db.prepare('INSERT OR IGNORE INTO reward_tasks VALUES(?)');
  let count=0;
  for(const r of after)if(finished(r)&&!done.has(r.id))count+=add.run(r.id).changes;
  return count;
}

export function wallet(db){
  const tasks=db.prepare('SELECT count(*) AS n FROM reward_tasks').get().n;
  const missions=db.prepare('SELECT count(*) AS n FROM tutorial_success').get().n;
  const xp=tasks*xpPerTask+missions*xpPerMission;
  const items=db.prepare('SELECT id,price FROM reward_items').all();
  const gems=Math.floor(xp/xpPerGem)-items.reduce((sum,item)=>sum+item.price,0);
  return {xp,gems,tasks,missions,owned:items.map(i=>i.id)};
}

// Restoring a backup never imports another account's balance or locked items.
export function wearable(db,value){
  const result=normalize(value);
  for(const item of catalog){
    if(item.price && result[item.slot]===item.id && !db.prepare('SELECT 1 FROM reward_items WHERE id=?').get(item.id))
      result[item.slot]=defaults[item.slot];
  }
  return result;
}

function reject(reason){throw Object.assign(new Error(reason),{status:400});}

// Runs inside the same transaction as the workspace revision check and save.
export function equip(store,cur,{sku,hood,buy}){
  const item=catalog.find(row=>row.id===sku);
  if(!item)reject('Item desconhecido.');
  const funds=wallet(store.db);
  if(item.price&&!funds.owned.includes(sku)){
    if(buy!==true)reject('Confirme a compra do item.');
    if(funds.xp<item.xp)reject('Acumule mais XP para liberar este item.');
    if(funds.gems<item.price)reject('Você ainda não tem gemas suficientes.');
    store.db.prepare('INSERT INTO reward_items VALUES(?,?)').run(sku,item.price);
  }
  const mascot=normalize(cur.state.mascot);
  mascot[item.slot]=sku;
  if(sku==='hoodie'&&typeof hood==='string'&&Object.hasOwn(colors,hood))mascot.hood=hood;
  return {...store.save(cur.rev,{...cur.state,mascot}),wallet:wallet(store.db)};
}
