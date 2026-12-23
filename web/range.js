// Local calendar days, including both ends. No UTC conversion or stored filters.
const stamp=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const day=s=>new Date(s+"T12:00:00");
const move=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
export const inRange=(value,range)=>!range || Boolean(value && value>=range.from && value<=range.to);
export const rangeName=r=>{
  const pretty=d=>day(d).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"2-digit"});
  return !r?"Filtrar prazos":r.from===r.to?pretty(r.from):pretty(r.from)+" – "+pretty(r.to);
};

export function pickRange({trigger,range,apply,I,title}){
  const now=new Date(), today=stamp(now);
  let from=range?.from, to=range?.to, cursor=from||today;
  if(!trigger)return;
  const box=document.createElement("section");
  box.className="rangeBox";
  box.popover="auto";
  box.setAttribute("role","dialog");
  box.setAttribute("aria-label",title);
  box.innerHTML=`
    <div class="rangeNav"><button type="button" aria-label="Mês anterior" data-shift="-1">${I("back")}</button><strong id="visibleMonth" aria-live="polite"></strong><button type="button" aria-label="Próximo mês" data-shift="1">${I("back")}</button></div>
    <div class="rangeWeek" aria-hidden="true">Dom Seg Ter Qua Qui Sex Sáb</div>
    <div class="rangeDays" role="group" aria-labelledby="visibleMonth"></div>
    <div class="rangeQuick"><button type="button" data-span="1">Hoje</button><button type="button" data-span="7">7 dias</button><button type="button" data-span="month">Este mês</button></div>
    <p role="status"></p>
    <div class="rangeActions"><button type="button" class="btn" data-clear>Limpar</button><button type="button" class="primary" data-apply>Aplicar</button></div>
  `;
  const grid=box.querySelector(".rangeDays");
  const cleanup=new AbortController();
  function place(){
    if(!trigger.isConnected){box.hidePopover();return}
    const r=trigger.getBoundingClientRect(),h=box.offsetHeight;
    const y=(r.bottom+6+h<=innerHeight-8 || r.top<innerHeight-r.bottom)?r.bottom+6:r.top-h-6;
    box.style.left=Math.max(8,Math.min(r.left,innerWidth-box.offsetWidth-8))+"px";
    box.style.top=Math.max(8,Math.min(y,innerHeight-h-8))+"px";
  }
  box.addEventListener("beforetoggle",event=>{
    if(event.newState!=="closed")return;
    cleanup.abort();
    trigger.setAttribute("aria-expanded","false");
    queueMicrotask(()=>box.remove());
  });
  trigger.setAttribute("aria-expanded","true");
  trigger.setAttribute("aria-haspopup","dialog");
  document.body.append(box);
  if(trigger.getBoundingClientRect().bottom>innerHeight || trigger.getBoundingClientRect().top<0)
    trigger.scrollIntoView({block:"center",behavior:"instant"});
  box.showPopover({source:trigger});
  window.addEventListener("resize",place,{signal:cleanup.signal});
  window.addEventListener("scroll",place,{capture:true,signal:cleanup.signal});
  window.addEventListener("hashchange",()=>box.hidePopover(),{signal:cleanup.signal});
  const week=box.querySelector(".rangeWeek");
  week.innerHTML=week.textContent.split(" ").map(s=>`<span>${s}</span>`).join("");
  function draw(focus=false){
    const d=day(cursor),first=new Date(d.getFullYear(),d.getMonth(),1,12);
    box.querySelector("strong").textContent=d.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
    const start=move(first,-first.getDay());
    const last=new Date(d.getFullYear(),d.getMonth()+1,0);
    const weeks=Math.ceil((first.getDay()+last.getDate())/7);
    grid.innerHTML=Array.from({length:weeks*7},(_,i)=>{
      const cell=move(start,i),key=stamp(cell),selected=key>=from && key<=(to||from);
      const part=selected?(key===from && key===(to||from)?"single":key===from?"start":key===to?"end":"middle"):"";
      return `<button type="button" data-day="${key}" data-range="${part}" data-outside="${cell.getMonth()!==d.getMonth()}" aria-label="${cell.toLocaleDateString("pt-BR",{dateStyle:"full"})}" aria-pressed="${selected}" ${key===today?'aria-current="date"':""} tabindex="${cursor===key?0:-1}">${cell.getDate()}</button>`;
    }).join("");
    box.querySelector("[role=status]").textContent=!from?"Selecione uma data ou um período.":rangeName({from,to:to||from})+(!to?" · Escolha o fim ou aplique.":"");
    box.querySelector("[data-apply]").disabled=!from;
    place();
    if(focus)grid.querySelector('[tabindex="0"]').focus({preventScroll:true});
  }
  function month(n){
    const d=day(cursor);
    const last=new Date(d.getFullYear(),d.getMonth()+n+1,0);
    cursor=stamp(new Date(last.getFullYear(),last.getMonth(),Math.min(last.getDate(),d.getDate())));
  }
  grid.onkeydown=e=>{
    const d=day(e.target.dataset.day);
    const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-d.getDay(),End:6-d.getDay()};
    if(Object.hasOwn(keys,e.key))cursor=stamp(move(d,keys[e.key]));
    else if(e.key==="PageUp"||e.key==="PageDown")month(e.key==="PageUp"?-1:1);
    else return;
    e.preventDefault();draw(true);
  };
  box.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    const {day:key,shift,span}=b.dataset;
    if(key){
      if(!from||to){from=key;to=undefined;}
      else [from,to]=[from,key].sort();
      cursor=key;
    }else if(shift)month(Number(shift));
    else if(span){
      const m=now.getMonth(),y=now.getFullYear();
      from=span==="month"?stamp(new Date(y,m,1)):today;
      to=span==="month"?stamp(new Date(y,m+1,0)):stamp(move(now,Number(span)-1));
      cursor=from;
    }else{
      box.hidePopover();
      apply(b.hasAttribute("data-clear")?null:{from,to:to||from});
      return;
    }
    draw(Boolean(key));
  };
  draw(true);
}
