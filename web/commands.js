// Native dialog adaptation of the 21st.dev command palette and shadcn Command.
const fold = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

export function matchCommand(title, query) {
  const q = fold(query.trim()), label = fold(title);
  if (!q) return {score:0, indices:[]};
  const start = label.indexOf(q);
  if (start >= 0) return {score:start, indices:Array.from(q, (_,i)=>start+i)};
  const indices = [];
  let offset=0;
  for (const char of q) {
    const i=label.indexOf(char,offset);
    if(i<0)return null;
    indices.push(i);
    offset=i+1;
  }
  return {score:100+offset-q.length, indices};
}

export function commandDialog({modal, close, esc, I, items, search, openSource}) {
  modal("Buscar no espaço", `<div class="commandPanel" data-slot="command">
    <form id="find">${I("search")}<input type="search" name="q" aria-label="Palavra ou trecho" placeholder="Buscar ou executar uma ação…" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="results" maxlength="180" autocomplete="off"><button type="button" class="escapeKey" aria-label="Fechar">Esc</button><i></i></form>
    <div class="commandSplit"><div id="results" role="listbox" aria-label="Resultados"></div><aside class="commandPreview"></aside></div>
    <footer><span role="status"></span><span class="keyTip"><kbd data-key="ArrowUp">↑</kbd><kbd data-key="ArrowDown">↓</kbd> mover &nbsp; <kbd>↵</kbd> abrir</span><button type="button" class="primary touchOpen">Abrir →</button></footer></div>`);
  const form=document.querySelector("#find"), input=form.elements.q;
  const panel=form.parentElement, list=panel.querySelector("#results");
  const preview=panel.querySelector("aside"), status=panel.querySelector('[role=status]');
  const open=panel.querySelector(".touchOpen");
  let active=0, rows=[], timer, request=0;
  open.onclick=()=>run(active);
  form.querySelector(".escapeKey").onclick=close;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  function select(i, scroll=true){
    if(!rows.length)return;
    const previous=list.querySelector('[aria-selected=true]');
    const start=previous?.getBoundingClientRect().top;
    previous?.setAttribute("aria-selected","false");
    active=(i+rows.length)%rows.length;
    const current=rows[active], el=list.querySelector(`#choice-${active}`);
    el.setAttribute("aria-selected","true");
    input.setAttribute("aria-activedescendant",el.id);
    preview.scrollTop=0;
    if(scroll)el.scrollIntoView({block:"nearest"});
    const dy=start-el.getBoundingClientRect().top;
    if(dy && Math.abs(dy)<150 && !reduce.matches){
      el.querySelector(".highlight").animate([{transform:`translateY(${dy}px)`},{transform:"none"}],{duration:190,easing:"cubic-bezier(.2,.85,.3,1)"});
    }
    preview.innerHTML=`<div data-slot="preview"><div class="previewArt">${I(current.icon)}</div><h3>${esc(current.title)}</h3><p>${esc(current.detail)}</p>
      ${current.details?`<dl>${current.details.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`:""}</div>`;
  }
  function draw(entries,message=""){
    rows=entries;
    open.disabled=!rows.length;
    let last="";
    list.innerHTML=rows.map(({group,title,indices,icon,subtitle},i)=>{
      const heading=last===group?"":`<div class="commandHeading" role="presentation">${esc(group)}</div>`;
      last=group;
      const label=title.split("").map((c,j)=>indices?.includes(j)?`<u>${esc(c)}</u>`:esc(c)).join("");
      return `${heading}<button type="button" class="result" data-i="${i}" id="choice-${i}" role="option" aria-selected="false" tabindex="-1"><i class="highlight"></i><i class="choiceIcon">${I(icon)}</i><span>${label}${subtitle?`<small>${esc(subtitle)}</small>`:""}</span></button>`;
    }).join("")||`<p class="empty">${message||"Nenhum resultado. Tente outra palavra."}</p>`;
    status.textContent=message||`${rows.length} resultado${rows.length===1?"":"s"}`;
    if(!rows.length){preview.replaceChildren();input.removeAttribute("aria-activedescendant");return;}
    select(Math.min(active,rows.length-1));
  }
  function update(){
    const q=input.value.trim(), generation=++request;
    clearTimeout(timer);
    active=0;
    const groups=new Map();
    for(const item of items){
      const hit=matchCommand(item.title,q);
      if(!hit)continue;
      if(!groups.has(item.group))groups.set(item.group,[]);
      groups.get(item.group).push({...item,...hit});
    }
    const local=[...groups.values()].map(group=>group.sort((a,b)=>a.score-b.score).slice(0,25))
      .sort((a,b)=>a[0].score-b[0].score).flat();
    draw(local,q?"Buscando nas fontes…":"");
    if(!q)return;
    timer=setTimeout(async()=>{
      if(!form.isConnected)return;
      try{
        const hits=await search(q);
        if(generation!==request || !form.isConnected)return;
        draw([...local,...hits.map(h=>({group:"Trechos das fontes",icon:"files",title:h.title,
          subtitle:h.loc+" · "+h.text.slice(0,90),detail:h.text,run:()=>openSource(h.owner,h.part)}))]);
      }catch{
        if(generation===request && form.isConnected)draw(local,"Falha ao consultar fontes.");
      }
    },140);
  }
  function run(i){
    if(!rows[i])return;
    clearTimeout(timer);
    close();
    rows[i].run();
  }
  form.onsubmit=e=>{e.preventDefault();e.stopPropagation();run(active)};
  input.oninput=()=>{
    update();
    const bar=form.querySelector("i");
    bar.hidden=!input.value;
    if(!reduce.matches)bar.animate([{scale:"0 1"},{scale:"1 1"}],{duration:520,easing:"ease-out"});
  };
  form.querySelector("i").hidden=true;
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(!reduce.matches && ["ArrowUp","ArrowDown"].includes(e.key))panel.querySelector(`kbd[data-key="${e.key}"]`)?.animate([{transform:"translateY(2px)"},{transform:"none"}],150);
    if(e.key==="Escape"){e.preventDefault();close();return;}
    const keys={ArrowDown:active+1,ArrowUp:active-1,Home:0,End:rows.length-1};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();select(keys[e.key]);}
  };
  list.onpointermove=e=>{
    const row=e.target.closest("[data-i]");
    if(e.pointerType==="mouse" && row && Number(row.dataset.i)!==active)select(Number(row.dataset.i),false);
  };
  list.onclick=e=>{
    const row=e.target.closest("[data-i]");
    if(!row)return;
    const i=Number(row.dataset.i);
    if(matchMedia("(pointer:coarse) and (min-width:640px)").matches && active!==i)select(i,false);
    else run(i);
  };
  preview.onpointermove=e=>{
    if(e.pointerType!=="mouse" || reduce.matches)return;
    const r=preview.getBoundingClientRect();
    preview.style.setProperty("--tilt",`${((e.clientX-r.left)/r.width-.5)*15}deg`);
    preview.style.setProperty("--pitch",`${(.5-(e.clientY-r.top)/r.height)*15}deg`);
  };
  preview.onpointerleave=()=>{preview.style.removeProperty("--tilt");preview.style.removeProperty("--pitch")};
  update();
}
