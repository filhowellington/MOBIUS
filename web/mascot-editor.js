import {catalog,categories,colors,normalize} from './mascot-options.js';

const gem='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#1586ed" d="M2 7 7 2H17L22 7V16L12 23 2 16Z"/><path fill="#38caff" d="M2 7 7 2H17L22 7 17 15 12 18 7 15Z"/><path fill="#b1f3ff" d="M2 7 7 2H12L8 9Z"/><path fill="#77e5ff" d="M12 2H17L22 7 16 9Z"/></svg>';
const star='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#ffba00" d="M10 3Q12-1 14 3L16 7 21 8Q25 9 22 12L18 16 19 21Q19 24 16 22L12 20 7 22Q4 24 5 20L6 16 2 12Q-1 9 3 8L8 7Z"/></svg>';
const lock='<svg aria-hidden="true" viewBox="0 0 24 24"><rect fill="currentColor" x="4" y="10" width="16" height="13" rx="4"/><path stroke="currentColor" stroke-width="3" fill="none" d="M7 10V7a5 5 0 0 1 10 0v3"/></svg>';
const landscape=`<svg aria-hidden="true" viewBox="0 0 380 430" preserveAspectRatio="none">
  <defs><linearGradient id="orbitSky" x2="0" y2="1">
    <stop stop-color="#11254f"/><stop offset=".6" stop-color="#2859ca"/><stop offset="1" stop-color="#6ccaff"/>
  </linearGradient></defs>
  <rect width="380" height="430" fill="url(#orbitSky)"/>
  <g fill="white">${Array.from({length:44},(_,i)=>`<circle cx="${(i*179+7)%380}" cy="${(i*123+i*i)%300}" r="${.7+i%3*.48}" opacity="${.3+i%5*.14}"/>`).join('')}</g>
  <path fill="#446cda" d="M0 260L83 211 137 265 280 236 334 202 380 229V430H0Z"/>
  <path fill="#284baf" d="M0 256L43 241 194 309 340 239 380 264V430H0Z"/>
  <path fill="#17367a" d="M0 290L178 315 380 281V430H0Z"/>
  <ellipse cx="190" cy="350" rx="189" ry="40" fill="#102457"/>
  <ellipse cx="190" cy="343" rx="156" ry="31" fill="#4374cf" stroke="#7be8ff" stroke-width="4"/>
  <ellipse cx="190" cy="343" rx="104" ry="19" fill="#2750ad"/>
  <ellipse cx="190" cy="343" rx="72" ry="11" fill="#172f80"/>
</svg>`;

export function openShop(initial,value,save){
  if(document.getElementById('mobiShop'))return;
  let wallet=initial, equipped=normalize(value),slot='extra',selected,hood=equipped.hood,pending=false;
  const dialog=document.createElement('dialog');
  dialog.id='mobiShop';
  dialog.setAttribute('aria-labelledby','shopTitle');
  dialog.innerHTML=`<header><h2 id="shopTitle">Loja do Mobi</h2><div class="purse"></div>
      <button class="shopClose" aria-label="Fechar loja" autofocus>×</button></header>
    <div class="shopBody">
      <section class="shopStage">${landscape}<mobi-pal preview></mobi-pal>
        <button class="shopReplay" aria-label="Repetir animação">↻ Repetir animação</button>
      </section>
      <div class="shopRack">
        <div class="shopTabs" role="group" aria-label="Coleções">${Object.entries(categories).map(([id,label])=>`<button data-slot="${id}">${label}</button>`).join('')}</div>
        <div class="shopItems"></div>
        <div class="shopDetails" aria-live="polite"></div>
        <button class="shopBuy"></button>
      </div>
    </div>
    <footer>Ganhe <b>10 XP e 2 gemas</b> por missão nova ou <b>5 XP e 1 gema</b> por tarefa concluída. Só as gemas são gastas.</footer>`;
  const $=s=>dialog.querySelector(s);
  const stage=$('.shopStage mobi-pal'),buy=$('.shopBuy'),rack=$('.shopItems');
  const owns=i=>!i.price||wallet.owned.includes(i.id);
  const using=i=>equipped[slot]===i.id && (i.id!=='hoodie'||hood===equipped.hood);
  const preview=i=>({...equipped,[slot]:i.id,hood});

  function select(item,notice=''){
    selected=item;
    for(const button of rack.children)button.setAttribute('aria-pressed',button.dataset.sku===item.id);
    stage.removeAttribute('react');
    stage.paint(preview(item),0);
    if(slot==='emote'||notice)stage.react();
    const missingXP=item.xp-wallet.xp,missingGems=item.price-wallet.gems;
    const locked=!owns(item)&&missingXP>0;
    const swatches=item.id==='hoodie'?`<div class="shopColors">${Object.entries(colors).map(([id,[name,color]])=>`<button data-color="${id}" aria-pressed="${hood===id}" aria-label="${name}" style="--swatch:${color}"></button>`).join('')}</div>`:'';
    $('.shopDetails').innerHTML=`<strong>${item.name}</strong>${swatches}<span>${(swatches?'':notice)||(locked?'Faltam '+missingXP+' XP · '+item.price+(item.price===1?' gema':' gemas'):!owns(item)&&missingGems>0?'Faltam '+missingGems+' gemas':'')}</span>`;
    buy.disabled=using(item)||locked||(!owns(item)&&missingGems>0);
    buy.innerHTML=using(item)?'✓ Em uso':locked?lock+' Libera com '+item.xp+' XP':owns(item)?'Usar agora':'Comprar e usar · '+gem+item.price;
  }
  function display(notice=''){
    $('.purse').innerHTML=`<span>${star}${wallet.xp} XP</span><span aria-label="${wallet.gems} gemas">${gem}${wallet.gems}</span>`;
    for(const tab of dialog.querySelectorAll('[data-slot]'))tab.setAttribute('aria-pressed',tab.dataset.slot===slot);
    const items=catalog.filter(i=>i.slot===slot);
    rack.innerHTML=items.map(i=>`<button data-sku="${i.id}">
      <mobi-pal preview still aria-hidden="true"></mobi-pal><b>${i.name}</b>
      <small>${using(i)?'✓ Em uso':owns(i)?'Disponível':i.xp>wallet.xp?lock+i.xp+' XP':gem+i.price}</small>
      </button>`).join('');
    items.forEach((i,k)=>{
      const m=rack.children[k].firstElementChild;
      m.paint(preview(i),0);
      if(slot==='emote')m.setAttribute('react',i.id);
    });
    select(items.find(i=>i.id===equipped[slot]),notice);
  }

  dialog.onclick=async e=>{
    const b=e.target.closest('button');
    if(!b||pending)return;
    if(b.matches('.shopClose'))dialog.close();
    if(b.matches('.shopReplay'))stage.react();
    if(b.dataset.slot){slot=b.dataset.slot;hood=equipped.hood;display();rack.scrollTop=0;}
    if(b.dataset.sku)select(catalog.find(i=>i.id===b.dataset.sku));
    if(b.dataset.color){
      hood=b.dataset.color;
      select(selected);
      $('[data-color="'+hood+'"]').focus({preventScroll:true});
    }
    if(b!==buy||buy.disabled)return;
    pending=true;
    buy.disabled=true;
    const purchase=!owns(selected);
    try{
      const result=await save({sku:selected.id,buy:purchase,hood});
      wallet=result.wallet;
      equipped=normalize(result.state.mascot);
      display(purchase?'Item adquirido!':'Visual atualizado!');
      $('[data-sku="'+selected.id+'"]').focus({preventScroll:true});
    }catch(error){
      $('.shopDetails span').textContent=error.message;
      buy.disabled=false;
    }finally{pending=false;}
  };
  dialog.oncancel=e=>{if(pending)e.preventDefault();};
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  display();
}
