import { commandDialog } from "./commands.js";
import { inRange, rangeName, pickRange } from "./range.js";
import { mountInvite } from './tutorial.js';
import { mascot, setMascot } from './mascot.js';
import { openShop } from './mascot-editor.js';
import { methods, profile, sessionSeconds, finishSession, suggestedPause, applyStudyPlan, nextFocus } from './study.js';
import { providers } from './providers.js';
import { notifyLogout, workspaceFetch } from "./session.js";
import { visualWorkspace } from "./overview.js";
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  play: "m8 4 12 8-12 8z",
  pause: "M8 5v14M16 5v14",
  reset: "M4 9a8 8 0 1 1 0 6m0-12v6h6",
  diagonal: "M5 19 18 6M7 6h11v11",
  back: "m15 5-7 7 7 7",
  home: "M3 10l9-7 9 7v10H5V10m5 10v-6h4v6",
  book: "M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Zm9 1v14",
  calendar: "M3 6h18v15H3zM7 3v6m10-6v6M3 11h18",
  task: "M4 4h16v16H4zM7 12l3 3 7-7",
  board: "M3 4h7v7H3zm11 9h7v7h-7zM7 11v5h7",
  files: "M4 6h7l2 2h8v12H3V6z",
  agent: "M12 2c0 6 3 9 9 10-6 1-9 4-9 10-1-6-4-9-10-10 6-1 9-4 10-10z",
  settings: "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6",
  search: "M17 17l5 5M19 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  page: "M6 3h8l4 4v14H6zM14 3v5h4",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  menu: "M3 6h18M3 12h18M3 18h18",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  sun: "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  enter: "M20 5v9H5m5-5-5 5 5 5",
  check: "M4 12l5 5L20 6",
  edit: "M4 16 16 4l4 4L8 20l-5 1z",
  network:"M5 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0m10-7a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0m0 14a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M10.5 10l5-3.5m-5 7.5 5 3.5",
  expandRail:"M6 3h4v7H3V6a3 3 0 0 1 3-3ZM14 3h4a3 3 0 0 1 3 3v4h-7ZM3 14h7v7H6a3 3 0 0 1-3-3ZM14 14h7v4a3 3 0 0 1-3 3h-4Z",
  leaf: "M4 18C2 9 9 4 21 3c0 11-5 18-13 16M4 21 16 8",
  stack: "m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5",
  text: "M4 6h16M4 12h16M4 18h10",
  link: "m9 14 6-6m-5 1 3-3a4 4 0 0 1 6 6l-3 3m-2 0-3 3a4 4 0 0 1-6-6l3-3",
  chev: "m9 5 7 7-7 7",
  up: "m5 15 7-7 7 7",
  down: "m5 9 7 7 7-7",
  trash: "M3 6h18M7 6l1 14h8l1-14M9 6V3h6v3",
  copy: "M9 8h11v13H9zM5 16H3V3h13v2",
  table: "M3 4h18v16H3zM3 9h18M9 9v11",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  upload: "M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5",
  bag: "M4 7h16l1 14H3zM8 10V6a4 4 0 1 1 8 0v4",
  pin: "M5 3h14l-3 5v4l3 4H5l3-4V8zM12 16v6",
  pen: "m4 20 4-1L21 6l-3-3L5 16zm9-12 3 3",
};
const I = (k) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k] || icons.page}"/></svg>`;
const ds = (a, id = "") => `data-act="${esc(a)}" data-id="${esc(id)}"`;
const btn = (a, label, icon = "", cls = "btn", id = "") =>
  `<button type="button" class="${cls}" ${ds(a, id)}>${icon ? I(icon) : ""}${esc(label)}</button>`;
const ib = (a, label, icon, id = "", cls = "") =>
  `<button type="button" title="${esc(label)}" aria-label="${esc(label)}" class="iconbtn ${cls}" ${ds(a, id)}>${I(icon)}</button>`;
const empty = (t) => `<p class="empty">${esc(t)}</p>`;
const id = () => crypto.randomUUID();
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const date = (s) => new Date(s + "T12:00:00");
const fmt = (d, opt) => d.toLocaleDateString("pt-BR", opt);
const opts = (arr, val) =>
  arr
    .map((v) => {
      const [k, n] = Array.isArray(v) ? v : [v, v];
      return `<option value="${esc(k)}"${k === val ? " selected" : ""}>${esc(n)}</option>`;
    })
    .join("");
const field = (key, label, value = "", type = "text", required = false) =>
  `<label>${esc(label)}<input name="${key}" type="${type}" value="${esc(value)}" ${required ? "required" : ""}></label>`;
const select = (key, label, arr, val) =>
  `<label>${esc(label)}<select name="${key}">${opts(arr, val)}</select></label>`;
const area = (key, label, v = "") =>
  `<label>${esc(label)}<textarea name="${key}">${esc(v)}</textarea></label>`;
const themes = [["botanico","Papel"],["indigo","Névoa"],["ambar","Areia"]];
const covers = [["estufa","Petróleo"],["oficina","Oceano"],["botanica","Azul"],["observatorio","Água"],["relevo","Areia"],["nenhuma","Sem capa"]];
const brandColors = {estufa:"petroleo",oficina:"oceano",botanica:"azul",observatorio:"agua",relevo:"areia",orbita:"azul",folhagem:"agua",herbario:"petroleo"};
const groups = ["Tarefa", "Projeto", "Matéria", "Ideia"],
  statuses = ["A fazer", "Em curso", "Concluído"];
const kinds = {
  shortcuts: "Atalhos de navegação",
  capture: "Captura rápida",
  today: "Tarefas de hoje",
  deadlines: "Próximos prazos",
  projects: "Galeria de projetos",
  subjects: "Galeria de matérias",
  sources: "Fontes recentes",
  table: "Tabela",
  calendar: "Calendário",
  board: "Quadro livre",
  heading: "Título",
  text: "Texto",
  list: "Lista",
  check: "Caixa de seleção",
  link: "Link",
  attachment: "Anexo",
};
const toolsNav = [
  ["brain","Segundo Cérebro","network"],
  ["projects", "Projetos", "stack"],
  ["tasks", "Atividades", "table"],
  ["study","Modo de estudo","book"],
  ["agenda", "Calendário", "calendar"],
  ["free", "Quadro livre", "board"],
  ["sources", "Fontes locais", "files"],
  ["agent", "Assistente de IA", "agent"],
];
const getPage = (key) => s.pages.find((p) => p.id === key),
  getRec = (key) => s.records.find((r) => r.id === key);
const art = (c) =>
  Object.hasOwn(brandColors,c) ? `/brand/${brandColors[c]}.svg` : "";
const defaultRec = (title = "", group = "Tarefa") => ({
  id: id(),
  group,
  title,
  date: "",
  status: "A fazer",
  priority: "Normal",
  cover: "folhagem",
  values: {},
});
let s,
  rev,
  route = "home",
  edit = false,
  filters = {},
  months = {},
  selectedDays = {},
  zooms = {},
  subject = "",
  agentReply = null,
  ai = null,
  processing = "",
  busy = false;
let dialogSave = null,
  toastTimer;
const dlg = $("#dialog");
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3800);
}
async function api(path, p, headers = {}) {
  const raw = p instanceof Blob;
  const res = await workspaceFetch(
    "/api/" + path,
    p === undefined
      ? {}
      : {
          method: "POST",
          headers: {
            "X-Mobius": "local",
            ...(!raw ? { "Content-Type": "application/json" } : {}),
            ...headers,
          },
          body: raw ? p : JSON.stringify(p),
        },
  );
  const data = await res.json();
  if (!res.ok) {
    if(res.status===401)location.reload();
    if (res.status === 409) {
      const fresh = await api("state");
      accept(fresh);
      close();
      render();
    }
    throw Error(data.error || "Falha ao gravar.");
  }
  return data;
}
function accept(v) {
  s = v.state;
  setMascot(s.mascot);
  rev = v.rev;
}
async function commit(fn, refresh = render) {
  if (busy) throw Error("Aguarde a gravação atual.");
  busy = true;
  try {
    const next = structuredClone(s);
    fn(next);
    accept(await api("save", { rev, state: next }));
    refresh();
  } finally {
    busy = false;
  }
}
function close() {
  if (dlg.open) dlg.close();
  dialogSave = null;
}
function modal(title, body, save = null, submit = "Salvar") {
  close();
  dialogSave = save;
  dlg.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${esc(title)}</h2>${ib("close", "Fechar", "close")}</div>${save ? `<form class="form" id="modalForm">${body}<p class="formErr" role="alert"></p><div class="actions">${btn("close", "Cancelar", "", "ghost")}<button class="primary">${esc(submit)}</button></div></form>` : `<div class="form">${body}<p class="formErr" role="alert"></p></div>`}`;
  dlg.setAttribute("aria-labelledby", "modalTitle");
  dlg.showModal();
  const first = dlg.querySelector("input[name=title]") || dlg.querySelector("input:not([type=file],[type=radio]),textarea,select");
  if (first) first.focus({preventScroll:true});
}
dlg.addEventListener("close", () => {
  if (!dlg.open) $("#toast").textContent = "";
});
function go(key) {
  edit = false;
  setMenu(false);
  if (location.hash !== "#" + key) {
    location.hash = key;
  } else {
    route = key;
    render();
  }
}
function setMenu(open) {
  document.body.classList.toggle("menu", open);
  $("#workspace").inert = open;
  syncRail();
  const toggle = $('#top [data-act="menu"]');
  toggle?.setAttribute("aria-expanded", String(open));
  if (open) $(".closeNav")?.focus();
  else if (document.activeElement?.closest("#sidebar")) toggle?.focus();
}
window.matchMedia("(max-width:850px)").addEventListener("change", () => setMenu(false));
function nav(key, title, icon, depth = 0) {
  return `<button type="button" aria-label="${esc(title)}" class="nav railButton ${route === key ? "active" : ""}" ${ds("go", key)} ${route === key ? 'aria-current="page"' : ""} style="padding-left:${10 + Math.min(depth, 3) * 12}px">${I(icon)}<span class="nt">${esc(title)}</span></button>`;
}
function tree(parent = null, depth = 0) {
  return s.pages
    .filter((p) => p.parent === parent)
    .map(
      (p) =>
        nav(
          p.id,
          p.title,
          { home: "home", studies: "book", weekly: "calendar" }[p.id] || "page",
          depth,
        ) + tree(p.id, depth + 1),
    )
    .join("");
}
// The same tree, timer and page controls serve both navigation widths.
const wideScreen=matchMedia("(min-width:851px)");
const hint=document.createElement('span');
hint.className='railHint';
hint.setAttribute('aria-hidden','true');
document.body.append(hint);
function showLabel(e){
  const item=e.target.closest('.railButton,.railPin');
  if(!item||!wideScreen.matches||document.body.classList.contains('wideRail'))return;
  if(hint.textContent===item.getAttribute('aria-label'))return;
  hint.textContent=item.getAttribute('aria-label');
  const box=item.getBoundingClientRect();
  hint.style.top=Math.min(innerHeight-24,Math.max(24,box.top+box.height/2))+'px';
}
const sidebar=$("#sidebar");
sidebar.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)showLabel(e)});
sidebar.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))showLabel(e)});
const hideLabel=()=>{hint.textContent=""};
for(const event of ['pointerout','focusout','scroll','click'])sidebar.addEventListener(event,hideLabel);
function syncRail(){
  sidebar.inert=!wideScreen.matches&&!document.body.classList.contains('menu');
}
syncRail();
wideScreen.addEventListener('change',syncRail);
wideScreen.addEventListener('change',()=>{if(s)rail()});
sidebar.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  hideLabel();
  if(wideScreen.matches && document.body.classList.contains('wideRail')) sidebar.querySelector('.railPin').click();
});
// Preserve focus and avoid rebuilding navigation when only panel content changes.
let railMarkup;
function renderRail(markup){
  if(railMarkup===markup)return;
  sidebar.innerHTML=markup;
  railMarkup=markup;
}
function rail() {
  const expanded=document.body.classList.contains('wideRail');
  hideLabel();
  const menuButton=`<button class="railPin" type="button" aria-expanded="${expanded}" aria-label="${expanded?"Recolher menu":"Menu de ferramentas"}" data-act="expandRail">${I(expanded?"close":"expandRail")}</button>`;
  // Compact layout follows the same order visually and for the keyboard.
  if(wideScreen.matches && !expanded){
    const home=nav('home',getPage('home')?.title||'Central pessoal','home');
    const tools=toolsNav.filter(([id])=>['brain','tasks','study'].includes(id));
    renderRail(home+tools.map(a=>nav(...a)).join('')+menuButton);
    return;
  }
  renderRail(
    `${ib("menu", "Fechar navegação", "close", "", "mobile closeNav")}${menuButton}<button class="brand" ${ds("go","home")} aria-label="MOBIUS, abrir página inicial"><img src="/brand/mobius-logo-branco.svg" alt="MOBIUS"></button><button aria-label="Buscar (Ctrl K)" class="searchBtn railButton" ${ds("search")}>${I("search")} <span class="nt">Buscar</span> <kbd>Ctrl</kbd><kbd>K</kbd></button><nav aria-label="Área de trabalho"><div class="sidehead">Área de trabalho</div>${toolsNav.filter(([id])=>["tasks","agenda","projects","brain","study"].includes(id)).map(a=>nav(...a)).join("")}</nav><nav aria-label="Minhas páginas"><div class="sidehead">Minhas páginas ${ib("newpage", "Criar página", "plus","","railButton addPage")}</div>${tree()}</nav><nav aria-label="Biblioteca"><div class="sidehead">Biblioteca</div>${toolsNav.filter(([id])=>!["projects","tasks","agenda","brain","study"].includes(id)).map(a=>nav(...a)).join("")}</nav><div class="railfoot">${focusView()}${nav("settings", "Configurações", "settings")}</div>`);
}

function studyHistory() {
  const range=filters.sessions?.range;
  const days=Object.entries(s.studyDays||{}).filter(([day])=>inRange(day,range)).sort(([a],[b])=>b.localeCompare(a));
  const count=days.reduce((total,[,day])=>total+day.sessions,0);
  return `<section class="panel studyHistory">
    ${panelHead("Histórico de estudo","clock",btn("dateRange",range?rangeName(range):"Filtrar período","calendar",range?"primary":"btn","sessions"))}
    <div class="sessionRows"><p>${count} ${count===1?"sessão concluída":"sessões concluídas"} · ${range?"Período selecionado":"Todo o histórico"}</p>
    ${days.map(([day,d])=>`<div><time datetime="${esc(day)}">${fmt(date(day),{dateStyle:"long"})}</time><strong>${d.sessions} ${d.sessions===1?"sessão":"sessões"}</strong>${d.achieved?"<small>Meta alcançada</small>":""}</div>`).join("")}</div>
  </section>`;
}
function studyView() {
  const p=profile(s), current=focusState(), days=Object.values(s.studyDays || {});
  const total=days.reduce((sum,d)=>sum+d.sessions,0), completed=s.studyDays?.[today()]?.sessions || 0;
  const badges=[["Primeiro foco","Conclua uma sessão",total>=1,"clock"],["Ritmo próprio","Alcance sua meta diária",days.some(d=>d.achieved),"sun"],["Persistência","Complete dez sessões",total>=10,"stack"]];
  const paused=current.mode==="break";
  return pageHead("Modo de estudo","book")+`<div class="studyLayout">
    <section class="studyStage"><div class="stageTop"><div><h2>${esc(methods[p.method].name)}</h2><small class="cycleSummary">${p.pause?`Pausa de ${p.pause} min`:"Sem pausa"} · ${s.studyCycle?"Só neste ciclo":"Meu padrão"}</small></div>${btn("studysettings","Personalizar","settings")}</div>
    <div class="studyScene"><div class="dial" style="--progress:${100*(1-current.remaining/sessionSeconds(s,current.mode))}%"><div><span>${paused?"Intervalo":"Foco"}</span><strong data-countdown role="timer">${clockText(current.remaining)}</strong></div></div>
    </div><div class="mobiFrame studyCoach" data-arrive="${paintedRoute!==route}"><div class="mobiCutout">${mascot(!current.remaining?5:current.endsAt&&!paused?2:paused?4:p.pose)}</div></div>
    <p class="studyTip">${!current.remaining ? (paused?"Pausa concluída. Pronto para a próxima sessão?":!p.pause?"Foco concluído. Quando quiser, inicie outro ciclo.":s.studyDays?.[today()]?.achieved?"Meta do dia alcançada! Sua conquista está salva. Vamos fazer uma pausa?":"Sessão concluída! Hora de uma pausa.") : paused?"Afaste os olhos da tela e alongue os ombros. Eu marco o tempo.":esc(methods[p.method].tip)}</p>
    <div class="studyTransport">${btn("focustoggle",current.endsAt && current.remaining?"Pausar":current.remaining?"Iniciar sessão":"Próxima sessão",current.endsAt && current.remaining?"pause":"play","primary")}${p.pause?btn("focusmode",paused?"Ir para foco":"Ir para intervalo","clock","btn",paused?"work":"break"):""}${ib("focusreset","Reiniciar sessão","reset")}</div></section>
    <aside class="studyLedger"><section><h2>Meta de hoje</h2><p class="goalCount">${completed} <small>/ ${p.goal} sessões</small></p><progress max="${p.goal}" value="${Math.min(p.goal,completed)}"></progress></section>
    <section><h2>Suas conquistas</h2>${badges.map(([title,detail,earned,icon])=>`<div class="achievement" data-earned="${earned}"><i>${I(icon)}</i><div><strong>${title}</strong><small>${earned?"Conquistada":detail}</small></div></div>`).join("")}</section></aside></div>${studyHistory()}`;
}
async function customizeMobi(){
  try{
    const funds=await api('shop');
    let shopRev=rev;
    openShop(funds,s.mascot,async options=>{
      const result=await api('shop',{...options,rev:shopRev});
      shopRev=result.rev;
      accept(result);
      render();
      updateChannel.postMessage('saved');
      return result;
    });
  }catch(error){report(error);}
}
window.addEventListener('mobius-shop',customizeMobi);
function studySettings() {
  const p=profile(s);
  const numberField=(key,label,value,max,min=1)=>`<div><label>${label}<input type="number" required name="${key}" min="${min}" max="${max}" value="${value}"></label>
    <input class="studySlider" aria-label="Ajustar ${label}" type="range" data-field="${key}" min="${min}" max="${max}" value="${value}"></div>`;
  modal("Personalizar estudo", `<div class="studyOptions"><fieldset class="methodChoices"><legend>Método</legend>${Object.entries(methods).map(([key,m])=>`<label><input type="radio" name="method" value="${key}" ${p.method===key?"checked":""}><span>${m.name}</span></label>`).join("")}</fieldset>
    <div class="studyFields">${numberField("work","Foco (min)",p.work,180)}${numberField("pause","Pausa (min)",p.pause,60,0)}${numberField("goal","Sessões por dia",p.goal,24)}</div>
    <div class="restAdvice"><div><strong>Mobi sugere</strong><span data-rest-advice aria-live="polite"></span></div><button type="button" class="btn" data-use-rest>Usar sugestão</button><button type="button" class="ghost" data-skip-rest>Sem pausa</button></div>
    <label class="rememberCycle"><input type="checkbox" name="remember"> Guardar método e tempos como meu padrão</label>
    <fieldset class="poseChoices"><legend>Pose do Mobi</legend>${["Boas-vindas","Guia","Organizador","Planejador","Ouvinte","Torcida"].map((name,i)=>`<label title="${name}"><input type="radio" name="pose" value="${i}" aria-label="${name}" ${i===p.pose?"checked":""}>${mascot(i)}</label>`).join("")}</fieldset>
    <small>O ciclo inclui foco e pausa. Ao mudar o tempo da etapa atual, o relógio reinicia.</small></div>`,async v=>{
      const updated={method:v.method,work:Number(v.work),pause:Number(v.pause),goal:Number(v.goal),pose:Number(v.pose)};
      await commit(n=>applyStudyPlan(n,updated,!!v.remember)); close();
    },"Aplicar ao ciclo");
  const form=dlg.querySelector("form"), fields=form.elements;
  const sliders=form.querySelectorAll('.studySlider');
  function syncRanges(){
    for(const slider of sliders){
      const source=fields[slider.dataset.field];
      if(source.validity.valid)slider.value=source.value;
      slider.style.setProperty('--fill',100*(slider.value-slider.min)/(slider.max-slider.min)+'%');
    }
  }
  for(const slider of sliders)slider.oninput=()=>{
    const field=fields[slider.dataset.field];
    field.value=slider.value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  };
  form.addEventListener('input',syncRanges);
  function refreshAdvice() {
    syncRanges();
    const work=fields.work.valueAsNumber, valid=fields.work.validity.valid && Number.isFinite(work);
    form.querySelector("[data-rest-advice]").textContent=valid ? `Para ${work} min de foco, experimente ${suggestedPause(work)} min de pausa.` : "Escolha de 1 a 180 minutos de foco.";
    form.querySelector("[data-use-rest]").disabled=!valid;
  }
  form.querySelector(".methodChoices").onchange=e=>{
    const m=methods[e.target.value];
    if(e.target.value!=="custom"){fields.work.value=m.work; fields.pause.value=m.pause;}
    refreshAdvice();
  };
  fields.work.oninput=()=>{fields.method.value="custom";refreshAdvice();};
  form.querySelector("[data-use-rest]").onclick=()=>{fields.pause.value=suggestedPause(fields.work.valueAsNumber);syncRanges();fields.pause.focus();};
  form.querySelector("[data-skip-rest]").onclick=()=>{fields.pause.value=0;syncRanges();fields.pause.focus();};
  refreshAdvice();
}

function focusState() {
  const saved = s.focusSession || {};
  const mode = saved.mode === "break" ? "break" : "work";
  const endsAt = Number.isFinite(saved.endsAt) && saved.endsAt > 0 ? saved.endsAt : 0;
  const remaining = endsAt
    ? Math.max(0, Math.min(sessionSeconds(s,mode), Math.ceil((endsAt - Date.now()) / 1000)))
    : Math.max(0, Math.min(sessionSeconds(s,mode), Number.isInteger(saved.remaining) ? saved.remaining : sessionSeconds(s,mode)));
  return {mode, endsAt, remaining};
}
function clockText(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}
function focusView() {
  const {mode, endsAt, remaining} = focusState();
  const running = Boolean(remaining && endsAt);
  const control = !remaining ? "Próxima sessão" : running ? "Pausar sessão" : "Iniciar sessão";
  return `<section class="focusBox" aria-label="Temporizador de foco"><div class="focusModes" aria-label="Duração"><button ${ds("focusmode","work")} aria-pressed="${mode === "work"}">Foco</button><button ${ds("focusmode","break")} ${profile(s).pause?"":"disabled"} aria-pressed="${mode === "break"}">Intervalo</button></div><div class="focusClock"><span data-countdown role="timer" aria-label="Tempo restante">${clockText(remaining)}</span><button class="focusToggle" ${ds("focustoggle")} title="${control}" aria-label="${control}">${I(running ? "pause" : "play")}</button></div><div class="focusEnd"><span>${!remaining ? "Sessão concluída" : (mode === "work" ? "Sessão de " : "Pausa de ") + sessionSeconds(s,mode)/60 + " minutos"}</span>${ib("focusreset","Reiniciar sessão", "reset")}</div></section>`;
}
let lastTimerText = "";
function tickFocus() {
  if (!s || document.hidden) return;
  const {endsAt, remaining} = focusState();
  const value = clockText(remaining);
  if (value === lastTimerText && !(endsAt && !remaining)) return;
  lastTimerText = value;
  if (route === "study") $(".dial")?.style.setProperty("--progress",100*(1-remaining/sessionSeconds(s,s.focusSession?.mode))+"%");
  document.querySelectorAll("[data-countdown]").forEach(el => { el.textContent = value; });
  if (endsAt && !remaining && !busy) {
    commit(n=>finishSession(n),refreshClocks).then(()=>toast("Sessão concluída.")).catch(()=>{});
  }
}
window.setInterval(tickFocus, 1000);
document.addEventListener("visibilitychange", tickFocus);
function refreshClocks(){
  const shortcut=$('.timeShortcut [data-countdown]');
  if(shortcut)shortcut.textContent=clockText(focusState().remaining);
  if(route==="study")render(); else if($("#sidebar .focusBox")){
    railMarkup=null;
    $("#sidebar .focusBox").outerHTML=focusView();
  }
}
function panelHead(title, icon, end = "") {
  return `<div class="sectionHead">${I(icon)}<h2>${esc(title)}</h2><div class="end">${end}</div></div>`;
}
function pageHead(title, icon, action = "") {
  const split=title.indexOf(" ");
  const heading=split<0?esc(title):esc(title.slice(0,split))+" <em>"+esc(title.slice(split+1))+"</em>";
  return `<header class="pageHead" data-primeira-dobra><div class="toolHeading"><h1>${heading}</h1><span class="toolIcon" aria-hidden="true">${I(icon)}</span></div>${action}</header>`;
}

function weekSummary() {
  const now = new Date();
  const monday = shift(now, -((now.getDay() + 6) % 7));
  const days = Array.from({length: 7}, (_, i) => shift(monday, i));
  const week = s.records.filter(r => r.group === "Tarefa" && r.date >= iso(monday) && r.date <= iso(days[6]));
  const counts = days.map(d => week.filter(r => r.date === iso(d)).length);
  const max = Math.max(1, ...counts);
  const done = week.filter(r => r.status === "Concluído").length;
  const bars = days.map((d, i) => {
    const label = fmt(d, {weekday:"short"}).replace(".", "");
    const description = label + ", " + counts[i] + (counts[i] === 1 ? " tarefa" : " tarefas");
    return `<button type="button" class="weekBar" ${ds("agendaDay",iso(d))} aria-label="${esc("Ver agenda de "+fmt(d,{day:"numeric",month:"long"})+", "+description)}" title="${esc(description)}"><div><i style="--value:${counts[i] / max}" class="${iso(d) === today() ? "currentDay" : ""}"></i></div><small>${esc(label)}</small></button>`;
  }).join("");
  return `<section class="weekSummary"><div class="weekHeader"><strong>${I("calendar")} Esta semana</strong>${ib("go","Abrir agenda da semana","diagonal","agenda")}</div><div class="weekTally"><b>${done}<small> / ${week.length}</small></b><span>tarefas concluídas</span></div><div class="weekChart" role="group" aria-label="${esc(days.map((d,i) => fmt(d,{weekday:"long"}) + ": " + counts[i]).join(", "))}">${bars}</div></section>`;
}

let homeTab="overview";
function homeAgenda() {
  const end=iso(shift(new Date(),homeTab==="today"?0:6));
  const rows=s.records.filter(r=>r.group==="Tarefa" && r.date>=today() && r.date<=end)
    .sort((a,b)=>a.date.localeCompare(b.date));
  return `<section class="panel homeAgenda">${panelHead(homeTab==="today"?"Hoje":"Próximos 7 dias","calendar",btn("go","Calendário","diagonal","btn","agenda"))}
    ${rows.map(r=>`<button ${ds("record",r.id)}><time>${fmt(date(r.date),{day:"2-digit",month:"short"})}</time><strong>${esc(r.title)}</strong><small>${esc(r.status)}</small>${I("diagonal")}</button>`).join("")||empty("Nenhuma tarefa com prazo neste período.")}
    ${btn("datedtask","Agendar para hoje","plus","ghost",today())}</section>`;
}
function pageBanner(page) {
  const image = art(page.cover);
  const day = fmt(new Date(), {weekday:"long", day:"numeric", month:"long"});
  const home = page.id === "home";
  if(home){
    const pending=s.records.filter(r=>r.group==="Tarefa"&&r.status!=="Concluído").sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999")||Number(b.priority==="Alta")-Number(a.priority==="Alta"));
    const next=pending[0];
    const link=next?"/studio.html?record="+encodeURIComponent(next.id):"/studio.html?date="+today();
    const parts=[...new Set(s.records.map(r=>r.values.subject).filter(Boolean))].slice(0,2);
    return `<header class="homeTitle" data-primeira-dobra><div><div class="homeDate">${esc(day)}</div><h1>${page.title==="Central pessoal"?"Central <em>pessoal</em>":esc(page.title)}</h1>${page.description&&page.description!=="Seu ponto de partida para organizar o dia."?`<p>${esc(page.description)}</p>`:""}</div><span class="chapterPrint" aria-hidden="true"><span class="woodcut" data-print="mapa"></span></span><div>${btn("editmode",edit?"Concluir edição":"Editar painel",edit?"check":"edit","btn")}${ib("pageconfig","Aparência da página","settings")}</div></header>
      <nav class="homeSections" aria-label="Resumo pessoal">${[["overview","Visão geral"],["today","Hoje"],["week","Próximos 7 dias"]].map(([key,name])=>`<button ${ds("homeTab",key)} aria-pressed="${homeTab===key}">${name}</button>`).join("")}</nav>
      <div class="workbench" data-summary="${homeTab}"><section class="workspaceHero nextUp mobiWelcome"><div class="mobiCardText"><div class="palTitle"><h2>Mobi</h2>${btn("customizemobi","Lojinha","bag","palEdit")}</div><p class="speech">${s.studyDays?.[today()]?.achieved?"Você alcançou sua meta de estudo de hoje! Suas conquistas estão no Modo de estudo.":next?`Sua próxima atividade é “${esc(next.title)}”. Vamos reservar um tempo para ela?`:"Olá! Sou o Mobi. Quer organizar sua primeira atividade ou começar uma sessão de estudo?"}</p><div class="mobiLinks"><a class="focusLink" href="${link}" target="_blank" rel="noopener">${next?"Abrir atividade":"Criar atividade"} ↗</a><a href="#study">Estudar →</a></div><div data-mobi-invite></div></div><div class="mobiPortrait">${mascot(s.studyDays?.[today()]?.achieved?5:profile(s).pose)}</div></section>
      ${homeTab==="overview"?weekSummary():homeAgenda()}
      <a class="mapEntry" href="/studio.html?space=brain&view=network"><div class="mapTitle"><strong>Segundo Cérebro</strong>${I("diagonal")}</div><div class="mapMini" aria-hidden="true">
        <svg class="branchesMini" viewBox="0 0 300 144" preserveAspectRatio="none" fill="none">
          <path d="M0 10Q45 17 52 49T102 72M0 124Q47 137 51 100T100 72M52 49 73 9M51 100 28 71M213 41Q253 28 271 0M213 41Q241 52 249 79T300 120M214 104Q271 92 296 57M249 79 261 128"/>
          <g><circle cx="52" cy="49" r="4"/><circle cx="73" cy="9" r="2"/><circle cx="51" cy="100" r="3"/><circle cx="28" cy="71" r="2"/><circle cx="249" cy="79" r="4"/><circle cx="261" cy="128" r="2"/><circle cx="296" cy="57" r="2"/></g>
        </svg><span class="miniHub"><img src="/brand/mobius-simbolo.svg" alt=""></span><span class="miniChildren">${(parts.length?parts:["Assuntos","Notas"]).map(x=>`<i>${esc(x)}</i>`).join("")}</span></div><span class="mapAction">Explorar mapa ${I("arrow")}</span></a></div>`;
  }
  return `<div class="workspaceIntro ${home ? "withSummary" : ""}"><header class="workspaceHero ${image ? "illustrated" : ""}">${image ? `<img class="heroArt" src="${image}" alt="" fetchpriority="high">` : ""}<div class="heroCopy"><div class="heroDate">${I(home ? "sun" : "page")} ${esc(day)}</div><h1>${esc(page.title)}</h1>${page.description ? `<p>${esc(page.description)}</p>` : ""}<div class="heroActions">${btn("editmode",edit ? "Concluir edição" : "Editar painel",edit ? "check" : "edit","heroButton")}${ib("pageconfig","Alterar capa e informações","settings","","heroSettings")}</div></div></header>${home ? weekSummary() : ""}</div>`;
}

let analysisPeriod = 7;
function studio(params) {
  window.open("/studio.html?" + new URLSearchParams(params), "_blank", "noopener");
}
let paintedRoute;
function render() {
  if (!s) return;
  document.documentElement.dataset.theme = s.theme;
  let p = getPage(route);
  if (!p && !toolsNav.some((t) => t[0] === route) && route !== "settings") {
    route = "home";
    p = getPage(route);
  }
  rail();
  const bottomNav=document.querySelector(".appDock");
  if(!bottomNav.childElementCount){
    const links=[["home","home","Início"],["tasks","grid","Atividades"],["agenda","calendar","Agenda"],["brain","board","Rede"]];
    bottomNav.innerHTML=links.map(([id,icon,label])=>{
      const href=id==="brain"?"/studio.html?space=brain&amp;view=network":"#"+id;
      return `<a href="${href}" data-route="${id}">${I(icon)}<span>${label}</span></a>`;
    }).join("");
  }
  if(route!==paintedRoute){
    for(const link of bottomNav.children){
      if(link.dataset.route===route)link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
  }
  const visual = visualWorkspace(s,{esc,I,btn,art,iso,shift});
  const title =
    p?.title || toolsNav.find((t) => t[0] === route)?.[1] || "Configurações";
  $("#main").dataset.view=route;
  document.title = title + " · MOBIUS";
  const header=$("#top");
  if(header.dataset.day!==today()){
    header.dataset.day=today();
    header.innerHTML =
    `<button type="button" class="iconbtn mobile" aria-label="Abrir navegação" aria-controls="sidebar" aria-expanded="${document.body.classList.contains("menu")}" ${ds("menu")}>${I("expandRail")}</button><button type="button" class="topBrand" aria-label="MOBIUS, início" ${ds("go","home")}><img src="/brand/mobius-logo.svg" alt=""></button><button class="topSearch" type="button" data-act="search" aria-label="Buscar e executar ações" aria-keyshortcuts="Control+k Meta+k">${I("search")}<span>Buscar</span><kbd>Ctrl</kbd><kbd>K</kbd></button><a href="#study" class="timeShortcut" title="Modo de estudo" aria-label="Modo de estudo">${I("clock")}<span data-countdown>${clockText(focusState().remaining)}</span></a><button type="button" class="guideLaunch" title="Tutorial" data-tutorial-open aria-label="Abrir tutorial"><b aria-hidden="true">?</b><span>Tutorial</span></button><a class="primary topNew" data-acao-principal data-primeira-dobra href="/studio.html?date=${today()}" target="_blank" rel="noopener">${I("plus")} Nova atividade</a><button type="button" class="signOut" title="Desconectar conta" data-act="logout" aria-label="Desconectar conta"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 4H4v16h6m4-13 5 5-5 5m-6-5h11"/></svg><span>Desconectar conta</span></button>`;
  }else{
    const time=header.querySelector('[data-countdown]');
    const value=clockText(focusState().remaining);
    if(time.textContent!==value)time.textContent=value;
  }
  if (p) {
    $("#main").innerHTML =
      pageBanner(p) + (p.id === "home" ? visual.indicators() : "") + `${edit ? `<div class="pagebar editorbar">${btn("pageconfig", "Página e aparência", "settings")}${btn("block", "Adicionar bloco", "plus")}${btn("duplicate", "Duplicar painel", "copy")}${btn("newpage", "Criar subpágina", "page", "btn", p.id)}</div>` : ""}<div class="grid">${p.blocks.map((b) => moduleView(b)).join("")}</div>${p.id === "home" ? visual.analytics(analysisPeriod) : ""}${p.blocks.length ? "" : empty("Página em branco. Abra “Editar painel” para adicionar o primeiro bloco.")}`;
  } else {
    const main = $("#main");
    switch (route) {
      case "brain":
        location.replace("/studio.html?space=brain&view=network");
        break;
      case "projects":
        main.innerHTML = pageHead(title, "stack", btn("newtask","Novo projeto","plus","primary","Projeto")) +
          projectSummary() + moduleView({id:"all-projects", kind:"projects", title:"Todos os projetos",status:projectPhase});
        break;
      case "tasks":
        main.innerHTML =
          pageHead(
            title,
            "table",
          ) + table({ id: "all", title: "Registros" });
        break;
      case "agenda":
        main.innerHTML =
          pageHead(
            title,
            "calendar",
          ) + `<div class="agendaSpread">${cal({id:"agenda",title:"Agenda"})}${upcomingList()}</div>` + visual.timeline();
        break;
      case "free":
        main.innerHTML =
          pageHead(title, "board") +
          board({ id: "free", title: "Meu quadro" });
        break;
      case "sources":
        main.innerHTML =
          pageHead(
            title,
            "files",
            btn("import", "Importar arquivo", "upload", "primary"),
          ) + sources(true);
        break;
      case "study": main.innerHTML=studyView(); break;
      case "agent":
        main.innerHTML = agentView();
        break;
      case "settings":
        main.innerHTML = settingsView();
        break;
    }
  }
  mountInvite(document.querySelector("[data-mobi-invite]"));
  if(route!==paintedRoute){document.dispatchEvent(new Event("mobius:navigate")); paintedRoute=route;}
}
function dayPlan(block, tasks) {
  const selected = selectedDays[block.id] || today();
  const start = shift(date(selected), -((date(selected).getDay() + 6) % 7));
  const week = Array.from({length:7}, (_,i) => {
    const d = shift(start, i);
    const key = iso(d);
    const count = tasks.filter(t => t.date === key).length;
    return `<button class="weekDay" ${ds("plandate",block.id)} data-date="${key}" aria-pressed="${key === selected}" aria-label="${esc(fmt(d, {weekday:"long",day:"numeric",month:"long"}))}, ${count} tarefas"><small>${esc(fmt(d,{weekday:"short"}).replace(".",""))}</small><b>${d.getDate()}</b><i class="${count ? "marked" : ""}" aria-hidden="true"></i></button>`;
  }).join("");
  const rows = tasks.filter(r => r.date === selected);
  const done = rows.filter(r => r.status === "Concluído").length;
  const list = rows.map(r => `<div class="taskrow"><button class="check ${r.status === "Concluído" ? "done" : ""}" ${ds("toggle",r.id)} aria-label="${esc("Alterar conclusão de " + r.title)}" aria-pressed="${r.status === "Concluído"}">${r.status === "Concluído" ? I("check") : ""}</button><button class="rowbtn ${r.status === "Concluído" ? "muted" : ""}" ${ds("record",r.id)}>${esc(r.title)}</button>${r.priority === "Alta" ? '<span class="badge warm">Alta</span>' : ""}</div>`).join("");
  return `<div class="panel dayPlan">${panelHead(block.title, "sun", `<span class="tiny">${done}/${rows.length} concluídas</span>${ib("datedtask","Adicionar tarefa do dia","plus",selected)}`)}<div class="weekStrip">${week}</div>${list || empty("Nenhuma tarefa neste dia.") + btn("datedtask","Planejar uma atividade","plus","ghost",selected)}</div>`;
}
function moduleView(b) {
  let inner = "";
  const k = b.kind;
  if (k === "shortcuts")
    inner =
      '<div class="panel">' +
      panelHead(b.title, "link") +
      '<div class="bodypad tools">' +
      btn("go", "Quadro livre", "board", "btn", "free") +
      btn("go", "Assistente de IA", "agent", "btn", "agent") +
      "</div></div>";
  else if (k === "capture")
    inner = `<form class="quick" data-quick="${esc(b.id)}"><span class="quickMark">${I("pen")}</span><input name="title" aria-label="${esc(b.title)}" placeholder="Capture uma ideia ou tarefa…" required><button class="btn">Capturar ${I("enter")}</button></form>`;
  else if (k === "today" || k === "deadlines") {
    let rows = s.records.filter(
      (r) =>
        r.group === "Tarefa" && (!b.subject || r.values.subject === b.subject),
    );
    if (k === "today") {
      inner = dayPlan(b, rows.filter(r => !b.priority || r.priority === b.priority));
    } else {
      rows = rows
        .filter((r) => r.date && r.date !== today() && r.status !== "Concluído")
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4);
      inner = `<div class="panel">${panelHead(b.title, "clock", ib("go", "Abrir calendário", "arrow", "agenda"))}${rows.map((r) => `<div class="deadline"><span class="daytag"><strong>${date(r.date).getDate()}</strong><small>${esc(fmt(date(r.date), { month: "short" }).replace(".", "").toUpperCase())}</small></span><button class="rowbtn" ${ds("record", r.id)}>${esc(r.title)}<small class="sub">${esc(r.values.subject || r.group)}</small></button>${r.date < today() ? '<span class="badge warm">Atrasada</span>' : ""}${I("chev")}</div>`).join("") || empty("Nenhum prazo pendente.")}</div>`;
    }
  } else if (k === "projects" || k === "subjects") {
    const group = k === "projects" ? "Projeto" : "Matéria";
    const rows = s.records.filter(
      (r) => r.group === group && (!b.status || r.status === b.status),
    );
    const projectCounts=new Map();
    if(k==="projects") for(const task of s.records){
      if(task.projectId && task.group==="Tarefa")projectCounts.set(task.projectId,1+(projectCounts.get(task.projectId)||0));
    }
    inner = `${b.id==="all-projects"?"":`<div class="galleryHead">${I(k === "projects" ? "stack" : "book")}<h2>${esc(b.title)}</h2><span class="tiny">${rows.length}</span>${ib("newtask", "Adicionar " + group.toLowerCase(), "plus", group)}</div>`}<div class="gallery">${rows.map((r) => `<button class="tile" ${ds(k === "projects" ? "record" : "subject", r.id)}>${art(r.cover) ? `<img class="cover" src="${art(r.cover)}" alt="">` : ""}<div class="tilebody"><div class="meta">${esc(r.values.subject || r.group)}${I("diagonal")}</div><h3>${esc(r.title)}</h3>${k === "projects" ? `<div class="progress"><span class="bar"><i style="width:${Math.min(100, Math.max(0, Number(r.values.progress) || 0))}%"></i></span>${esc(r.values.progress || 0)}%</div><div class="projectFoot"><span class="badge" data-phase="${statuses.indexOf(r.status)}">${esc(r.status)}</span><span>${projectCounts.get(r.id)||0} ${projectCounts.get(r.id)===1?"tarefa":"tarefas"}</span></div>` : `<small class="sub">Atividades e notas ${I("arrow")}</small>`}</div></button>`).join("")}</div>${rows.length ? "" : b.id==="all-projects" && projectPhase ? empty("Nenhum projeto nesta etapa.") : b.id==="all-projects" ? `<div class="firstItem">${I("stack")}<div><h2>Crie seu primeiro projeto</h2><p>Reúna as tarefas de uma entrega e acompanhe o andamento aqui.</p>${btn("newtask","Criar projeto","plus","primary","Projeto")}</div></div>` : empty("Galeria vazia.")}`;
  } else if (k === "calendar") inner = cal(b);
  else if (k === "table") inner = table(b);
  else if (k === "board") inner = board(b);
  else if (k === "sources")
    inner = `<div class="panel">${panelHead(b.title, "files", ib("go", "Ver todas as fontes", "arrow", "sources"))}${sourceRows(false, b.subject)}</div>`;
  else {
    const url = safeUrl(b.url);
    let body = "";
    if (k === "list")
      body = `<ul>${(b.text || "")
        .split("\n")
        .map((i) => `<li>${esc(i)}</li>`)
        .join("")}</ul>`;
    else if (k === "check")
      body = `<label><input type="checkbox" data-check="${esc(b.id)}" ${b.checked ? "checked" : ""}> ${esc(b.text)}</label>`;
    else if (k === "link")
      body = url
        ? `<a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(b.text || url)}</a>`
        : empty("Link sem endereço válido.");
    else if (k === "attachment")
      body = b.file
        ? btn("source", "Abrir anexo", "files", "btn", b.file)
        : btn("block", "Vincular anexo", "files", "btn", b.id);
    else if (k !== "heading") body = `<div class="prose">${esc(b.text)}</div>`;
    inner = `<div class="panel">${panelHead(b.title, k === "attachment" ? "files" : "text", ib("block", "Editar bloco", "edit", b.id))}${body ? `<div class="bodypad">${body}</div>` : ""}</div>`;
  }
  return `<section class="module ${b.width === "metade" ? "half" : ""}" data-blockid="${esc(b.id)}">${edit ? `<div class="editrow"><strong>${esc(b.title)}</strong>${ib("blockup", "Mover seção acima", "up", b.id)}${ib("blockdown", "Mover seção abaixo", "down", b.id)}${ib("block", "Configurar bloco", "settings", b.id)}${ib("removeblock", "Remover bloco", "trash", b.id)}</div>` : ""}${inner}</section>`;
}
function safeUrl(x) {
  try {
    const u = new URL(x);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

function filterProps(b) {
  return { ...b, ...filters[b.id] };
}
function filtered(b) {
  const f = filterProps(b),
    rows = s.records.filter(
      (r) =>
        inRange(r.date, f.range) &&
        (!f.group || r.group === f.group) &&
        (!f.status || r.status === f.status) &&
        (!f.subject || r.values.subject === f.subject) &&
        (!f.term ||
          [r.title, ...Object.values(r.values)]
            .join(" ")
            .toLocaleLowerCase()
            .includes(f.term.toLocaleLowerCase())) &&
        (!f.prop ||
          !f.value ||
          String(r.values[f.prop] || "")
            .toLocaleLowerCase()
            .includes(f.value.toLocaleLowerCase())),
    );
  const key = f.sort || "title";
  return rows.sort((a, c) =>
    String((a[key] ?? a.values[key]) || "\uffff").localeCompare(
      String((c[key] ?? c.values[key]) || "\uffff"),
      "pt-BR",
      { numeric: true },
    ),
  );
}
function table(b) {
  const f = filterProps(b);
  const filter = (key, label, values) =>
    `<select aria-label="${label}" data-filter="${key}" data-view="${esc(b.id)}">${opts(values, f[key] || "")}</select>`;
  const asBoard = f.display === "kanban";
  const switchView = [["table","Tabela","table"],["kanban","Quadro","board"]]
    .map(([key,label,icon]) => `<button type="button" ${ds("tableview",b.id)} data-display="${key}" aria-pressed="${key === (asBoard ? "kanban" : "table")}">${I(icon)}${label}</button>`).join("");
  const rows = filtered(b);
  const clearable=b.id==="all" && Boolean(f.group||f.status||f.subject||f.term||f.value||f.range);
  const count='<span class="recordTotal" aria-live="polite">'+rows.length+' de '+s.records.length+'</span>';
  const header = '<div class="registerTools">'+panelHead(b.title,"table",count+btn("newtask","Registro","plus","btn",f.group)) +
    `<div class="viewOptions" role="group" aria-label="Visualização dos registros">${switchView}</div></div><div class="filterbar">${clearable?btn("clearRecords","Limpar filtros","close","btn"):""}${filter("group", "Filtrar tipo", [["", "Todos os tipos"], ...groups])}${filter("status", "Filtrar status", [["", "Todos os status"], ...statuses])}${filter("subject", "Filtrar matéria", [["", "Todas as matérias"], ...new Set(s.records.map((r) => r.values.subject).filter(Boolean))])}${btn("dateRange",rangeName(f.range),"calendar",f.range?"primary":"btn",b.id)}${filter("sort", "Ordenar registros", [["title", "Ordem alfabética"], ["date", "Por prazo"], ["status", "Por status"], ...s.fields.map((x) => [x.id, x.name])])}${btn("advanced", "Filtrar propriedade", "settings", "ghost", b.id)}${btn("field", "Propriedade", "plus", "ghost")}</div>`;
  if(!s.records.length && b.id==="all")return '<section class="panel">'+header+(asBoard?kanban([]):'')+'<div class="firstItem">'+I("table")+'<div><h2>Crie seu primeiro registro</h2><p>Organize uma tarefa, um projeto, uma matéria ou uma ideia.</p>'+btn("newtask","Criar registro","plus","primary")+'</div></div></section>';
  if (asBoard) return `<section class="panel">${header}${kanban(rows)}</section>`;
  return `<section class="panel">${header}<div class="scroll"><table><thead><tr>${["Registro", "Tipo", "Status", "Prazo", ...s.fields.map((x) => x.name)].map((v) => `<th scope="col">${esc(v)}</th>`).join("")}</tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr><td><button ${ds("record", r.id)}>${esc(r.title)}</button></td><td>${esc(r.group)}</td><td><span class="badge" data-phase="${statuses.indexOf(r.status)}">${esc(r.status)}</span></td><td data-field-label="Prazo">${r.date ? esc(fmt(date(r.date), { day: "2-digit", month: "short" })) : "—"}</td>${s.fields.map((x) => `<td data-field-label="${esc(x.name)}">${esc(r.values[x.id] || "—")}</td>`).join("")}</tr>`,
    )
    .join(
      "",
    )}</tbody></table>${rows.length ? "" : empty("Nenhum registro nesta visualização.")}</div></section>`;
}
function kanban(rows) {
  return `<div class="kanban">${statuses.map(status => {
    const items = rows.filter(r => r.status === status);
    const cards = items.map(r => `<article class="kanbanCard" draggable="true" data-record-card="${esc(r.id)}"><small>${esc([r.group,r.values.subject].filter(Boolean).join(" · "))}</small><button class="rowbtn" ${ds("record",r.id)}>${esc(r.title)}</button>${r.date ? `<span class="kanbanDate">${I("calendar")}${esc(fmt(date(r.date),{day:"2-digit",month:"short"}))}</span>` : ""}<select aria-label="${esc("Status de " + r.title)}" data-record-status="${esc(r.id)}">${opts(statuses,status)}</select></article>`).join("");
    return `<section class="kanbanLane" data-lane="${esc(status)}"><h3>${esc(status)} <span>${items.length}</span></h3>${cards || empty("Nenhum registro.")}</section>`;
  }).join("")}</div>`;
}
async function setRecordStatus(key, status) {
  const record = getRec(key);
  if (!record || !statuses.includes(status) || record.status === status) return;
  await commit(n => { n.records.find(r => r.id === key).status = status; });
  toast(record.title + " · " + status);
}
function shift(d, n) {
  const t = new Date(d);
  t.setDate(t.getDate() + n);
  return t;
}
function choosePeriod(id) {
  const cfg=months[id]||{};
  const start=date(cfg.anchor||today());
  const initialYear=start.getFullYear();
  const monthNames=Array.from({length:12},(_,i)=>fmt(new Date(2025,i,1),{month:'long'}));
  const years=Array.from({length:101},(_,i)=>String(initialYear+i-50));
  const reel=(label,items)=>`<div class="dateReel" tabindex="0" role="listbox" aria-label="${label}">${items.map((item,i)=>`<div role="option" id="reel-${label}-${i}">${esc(item)}</div>`).join('')}</div>`;
  modal('Ir para o mês',`<div class="periodReels">${reel('Mês',monthNames)}${reel('Ano',years)}</div>`,()=>{
    const anchor=iso(new Date(Number(years[year.index()]),month.index(),1,12));
    months[id]={...cfg,anchor,selected:anchor};
    close();
    render();
    document.querySelector('[data-act=caljump][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
  },'Mostrar mês');
  function setup(wheel,selected){
    const options=Array.from(wheel.children);
    const height=options[0].offsetHeight;
    const clamp=i=>Math.min(options.length-1,Math.max(0,i));
    const index=()=>clamp(Math.round(wheel.scrollTop/height));
    function mark(){
      const next=options[index()];
      wheel.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');
      next.setAttribute('aria-selected','true');
      wheel.setAttribute('aria-activedescendant',next.id);
    }
    const move=i=>{wheel.scrollTop=clamp(i)*height;mark()};
    wheel.onscroll=mark;
    wheel.onclick=e=>{if(options.includes(e.target))move(options.indexOf(e.target))};
    wheel.onkeydown=e=>{
      const current=index();
      const next={Home:0,End:options.length-1,ArrowDown:current+1,ArrowUp:current-1,PageDown:current+5,PageUp:current-5}[e.key];
      if(next!==undefined){e.preventDefault();move(next)}
      if(e.key==='Enter'){e.preventDefault();wheel.closest('form').requestSubmit()}
    };
    move(selected);
    return {index};
  }
  const wheels=dlg.querySelectorAll('.dateReel');
  const month=setup(wheels[0],start.getMonth()),year=setup(wheels[1],50);
  wheels[0].focus({preventScroll:true});
}
function cal(b) {
  const cfg = months[b.id] || {},
    anchor = date(cfg.anchor || today()),
    weekly = (cfg.period || b.period) === "week";
  const first = weekly
    ? anchor
    : new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
  const start = shift(first, -((first.getDay() + 6) % 7)),
    days = weekly
      ? 7
      : Math.ceil(
          (((first.getDay() + 6) % 7) +
            new Date(
              anchor.getFullYear(),
              anchor.getMonth() + 1,
              0,
            ).getDate()) /
            7,
        ) * 7;
  const tasks = filtered({ ...b, group: "Tarefa" });
  const selected = cfg.selected || iso(anchor);
  const eventButton = r => `<button class="event" data-status="${r.status === "Concluído" ? "done" : r.status === "Em curso" ? "active" : "pending"}" ${ds("record",r.id)} aria-label="${esc(r.title + ", " + r.status)}">${esc(r.title)}</button>`;
  return `<section class="panel calPanel">${b.id==="agenda"?"":panelHead(b.title, "calendar", ib("datedtask", "Criar tarefa", "plus", selected))}<div class="filterbar"><div class="calendarNav" role="group" aria-label="Navegar por datas">${ib("calprev", "Período anterior", "back", b.id)}<button type="button" class="calJump" aria-label="Escolher mês e ano" aria-haspopup="dialog" ${ds("caljump",b.id)}><strong>${esc(weekly ? fmt(start, { day: "numeric", month: "short" }) + " – " + fmt(shift(start, 6), { day: "numeric", month: "short" }) : fmt(anchor, { month: "long", year: "numeric" }))}</strong></button>${ib("calnext", "Período seguinte", "chev", b.id)}</div>${btn("calnow", "Hoje", "", "ghost", b.id)}${btn("calperiod", weekly ? "Ver mês" : "Ver semana", "", "btn", b.id)}${b.id==="agenda"?ib("datedtask","Criar tarefa","plus",selected):""}</div><div class="calendar">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((n) => `<div class="dow">${n}</div>`).join("")}${Array.from(
    { length: days },
    (_, i) => {
      const d = shift(start, i),
        key = iso(d);
      const appointments = tasks.filter(r => r.date === key);
      const dayLabel = fmt(d, {day:"numeric",month:"long"});
      return `<div class="day ${key === today() ? "today" : ""} ${!weekly && d.getMonth() !== anchor.getMonth() ? "outside" : ""}"><button class="fullDate" ${ds("datedtask",key)} title="Criar tarefa em ${esc(dayLabel)}">${d.getDate()}</button><button class="compactDate" ${ds("calday",b.id)} data-date="${key}" aria-label="${esc(dayLabel)}, ${appointments.length} tarefas" aria-pressed="${selected === key}">${d.getDate()}<i class="${appointments.length ? "marked" : ""}"></i></button>${appointments.map(eventButton).join("")}</div>`;
    },
  ).join("")}</div><div class="dayDetails"><strong>${esc(fmt(date(selected),{weekday:"long",day:"numeric",month:"long"}))}</strong>${tasks.filter(r => r.date === selected).map(eventButton).join("") || empty("Nenhuma tarefa neste dia.")}${btn("datedtask","Adicionar tarefa","plus","ghost",selected)}</div></section>`;
}
function contextCover(item, caption) {
  if (!item) return "";
  const image = art(item.cover);
  return `<div class="contextCover">${image ? `<img src="${image}" alt="">` : I("page")}<div><small>${esc(caption)}</small><strong>${esc(item.title)}</strong></div></div>`;
}

let boardDraft="", boardQuestion="", boardAnswer="", boardPending=false, boardHits=[], boardCanSave=false;
function clearBoardExchange(){
  boardQuestion=boardAnswer=boardDraft="";
  boardHits=[];
  boardCanSave=false;
}
function boardCompanion(){
  const online=!!ai?.ready;
  const reply=boardPending?"Pensando…":boardAnswer;
  return `<div class="boardCompanion">
    ${boardQuestion?`<div class="boardThread" role="log" aria-live="polite"><p>${esc(boardQuestion)}</p>
      <article><b>Mobi</b><p>${esc(reply)}</p>${hitsView(boardHits)}${boardCanSave?btn("boardReply","Criar cartão com a resposta","plus","btn"):""}</article></div>`:""}
    <form id="boardAsk">
      <a href="#agent" aria-label="Abrir assistente de IA">${mascot(boardPending?3:boardQuestion?5:4)}</a>
      <div><label for="boardPrompt">Mobi · ${online?"Conversa com IA":"Busca local"}</label>
      <input id="boardPrompt" name="q" maxlength="12000" required placeholder="${online?"Faça uma pergunta ao Mobi…":"Pesquisar nas suas fontes…"}" value="${esc(boardDraft)}" ${boardPending?"disabled":""}></div>
      ${online?"":'<a class="connectBoard" href="#agent">Conectar IA</a>'}
      <button class="primary" aria-label="${online?"Enviar mensagem":"Buscar nas fontes"}" ${boardPending?"disabled":""}>${I("arrow")}</button>
    </form>
    ${online?"<small>Apenas a pergunta é enviada ao provedor. Os cartões ficam aqui.</small>":""}
  </div>`;
}
// Update only the companion, keeping zoom, scroll and the cards under the pointer.
function refreshCompanion(){
  const current=$(".boardCompanion");
  if(current){
    current.outerHTML=boardCompanion();
    if(!boardPending && !dlg.open)$("#boardPrompt").focus({preventScroll:true});
  }
}
function board(b) {
  const cards = s.cards.filter((c) => c.board === b.id),
    zoom = zooms[b.id] || 1;
  const w = Math.max(1000, ...cards.map((c) => c.x + 320)),
    h = Math.max(550, ...cards.map((c) => c.y + 230));
  const point = (k) => cards.find((c) => c.id === k);
  return `<section class="panel">${panelHead(b.title, "board", btn("addcard", "Cartão", "plus", "btn", b.id))}<div class="filterbar">${btn("connect", "Conectar", "link", "btn", b.id)}<div class="boardZoom" role="group" aria-label="Zoom do quadro">${btn("zoomout", "−", "", "btn", b.id)}<span class="tiny">${Math.round(zoom * 100)}%</span>${btn("zoomin", "+", "", "btn", b.id)}</div><span class="hint">Clique duas vezes no fundo para criar. Arraste a alça para conectar.</span></div><div class="boardview" data-board="${esc(b.id)}" tabindex="0" aria-label="Navegação do quadro"><div class="boardcanvas" style="width:${w * zoom}px;height:${h * zoom}px"><div class="boardinner" style="width:${w}px;height:${h}px;transform:scale(${zoom})"><svg class="wires" width="${w}" height="${h}" aria-hidden="true">${s.edges
    .filter((e) => point(e.a) && point(e.b))
    .map(
      (e) =>
        `<line data-edge="${esc(e.id)}" data-from="${esc(e.a)}" data-to="${esc(e.b)}" x1="${point(e.a).x + 95}" y1="${point(e.a).y + 45}" x2="${point(e.b).x + 95}" y2="${point(e.b).y + 45}"/>`,
    )
    .join("")}</svg>${cards
    .map((c) => {
      const r = getRec(c.record);
      const image = art((r || getPage(c.page))?.cover);
      return `<button class="card${image ? " linkedCard" : ""}" data-card="${esc(c.id)}" ${ds("card", c.id)} style="left:${c.x}px;top:${c.y}px">${image ? `<img class="cardImage" src="${image}" alt="" draggable="false">` : ""}<span class="smallcaps">${r ? "Tarefa vinculada" : c.page ? "Página vinculada" : "Cartão"}</span><span class="cardname">${esc(r?.title || c.text || getPage(c.page)?.title)}</span>${r ? `<span class="sub">${esc(r.status)} · ${esc(r.date || "Sem prazo")}</span>` : ""}<span class="nodeHandle" aria-hidden="true" title="Arraste para conectar"></span></button>`;
    })
    .join("")}</div></div></div>${b.id==="free"?boardCompanion():""}</section>`;
}
function sourceList() {
  const at = s.attachments.map((a) => ({
    id: a.id,
    updated: a.updated,
    title: a.name,
    loc: a.status,
    type: "Arquivo",
    icon: "files",
  }));
  const notes = s.pages.flatMap((p) =>
    p.blocks
      .filter((b) =>
        ["text", "heading", "list", "check", "link"].includes(b.kind),
      )
      .map((b) => ({
        id: b.id,
        updated: b.updated,
        title: b.title,
        loc: p.title,
        cover: p.cover,
        type: "Nota",
        subject: b.subject,
        icon: "page",
      })),
  );
  const cards = s.cards.map((c) => ({
    id: c.id,
    updated: c.updated,
    title: getRec(c.record)?.title || c.text || "Cartão",
    cover: (getRec(c.record) || getPage(c.page))?.cover,
    loc: "Quadro livre",
    type: "Cartão",
    icon: "board",
  }));
  const mapNotes=(s.knowledgeLayouts||[]).flatMap(l=>l.blocks.filter(b=>b.type==="text"&&b.text.trim()).map(b=>({id:b.id,updated:b.updated,title:b.text.slice(0,80),loc:l.title||"Segundo Cérebro",type:"Nota",icon:"board"})));
  return [...at.reverse(), ...notes, ...cards,...mapNotes].sort(
    (a, b) => (b.updated || 0) - (a.updated || 0),
  );
}
function sourceRows(all, sub, kind="Todas") {
  const list = sourceList().filter(x=>(!sub || x.subject===sub) && (kind==="Todas" || kind===x.type));
  return (
    (all ? list : list.slice(0, 4))
      .map(
        (x) =>
          `<div class="sourcerow"><span class="sourceType" data-kind="${esc(x.type)}">${I(x.icon)}</span><button class="rowbtn" ${ds("source", x.id)}>${esc(x.title)}<span class="sub">${esc(x.loc)}</span></button><span class="badge">${esc(x.type)}</span>${all ? `<button class="iconbtn sourcePin" type="button" ${ds("readingMark",x.id)} aria-label="${esc("Marcar para leitura: " + x.title)}" aria-pressed="${s.readingSource === x.id}">${I("pin")}</button>` : ""}</div>`,
      )
      .join("") || empty("Nenhuma fonte disponível.")
  );
}
let projectPhase="";
function projectSummary() {
  const projects=s.records.filter(r=>r.group==="Projeto");
  return `<nav class="homeSections phaseTabs" aria-label="Filtrar projetos">${["",...statuses].map(status=>
    `<button ${ds("projectPhase",status)} aria-pressed="${projectPhase===status}">${esc(status||"Todos")} <span>${projects.filter(r=>!status||r.status===status).length}</span></button>`
  ).join("")}</nav>`;
}
function upcomingList() {
  const tasks=s.records.filter(r=>r.group==="Tarefa" && r.status!=="Concluído" && r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
  return `<aside class="agendaList"><h2>Próximos prazos</h2>${tasks.map(r=>`<button ${ds("record",r.id)}><time datetime="${esc(r.date)}"><b>${date(r.date).getDate()}</b>${esc(fmt(date(r.date),{month:"short"}))}</time><span><strong>${esc(r.title)}</strong><small>${esc(r.values.subject || r.status)}</small></span>${I("chev")}</button>`).join("") || '<p>As tarefas com prazo a partir de hoje aparecem aqui.</p>'}${btn("datedtask","Agendar tarefa","plus","btn",today())}</aside>`;
}
let sourceKind="Todas";
function sources(all) {
  if(all && !processing && !sourceList().length)return '<section class="panel">'+panelHead("Biblioteca local","files")+'<div class="firstItem">'+I("files")+'<div><h2>Adicione sua primeira fonte</h2><p>Importe um PDF, DOCX ou TXT para pesquisar trechos e usá-los nas suas notas.</p>'+btn("import","Escolher arquivo","upload","primary")+'</div></div></section>';
  const pinned = sourceList().find(x=>x.id===s.readingSource);
  const reading = pinned ? `<button class="readingCard" ${ds("source",pinned.id)}>${I("book")}<span><small>Continuar leitura</small><strong>${esc(pinned.title)}</strong></span>${I("arrow")}</button>` : "";
  return reading + `<div class="panel"><div class="libraryFilters"><div class="sourceTabs" role="group" aria-label="Tipo de fonte">${[["Todas","Todas"],["Arquivo","Arquivos"],["Nota","Notas"],["Cartão","Cartões"]].map(([key,label])=>`<button ${ds("sourcekind",key)} aria-pressed="${sourceKind===key}">${label}</button>`).join("")}</div>${btn("search","Buscar trechos","search","btn")}</div>${processing ? `<p class="bodypad" role="status">${esc(processing)}</p>` : ""}${sourceRows(all,null,sourceKind)}</div>`;
}
function settingsView() {
  const item=(icon,title,body)=>`<div class="settingItem"><span>${I(icon)}${title}</span><div class="settingActions">${body}</div></div>`;
  const group=(title,rows)=>`<section class="settingsGroup"><h2>${title}</h2>${rows}</section>`;
  return pageHead("Configurações","settings")+`<div class="preferencesGrid">
    ${group("Seu espaço",item("edit","Mobi",btn("customizemobi","Loja do Mobi","bag"))+item("sun","Tema",themes.map(([k,v])=>`<button class="btn palette" ${ds("theme",k)} aria-pressed="${s.theme===k}"><i></i>${esc(v)}${s.theme===k?I("check"):""}</button>`).join(""))+item("calendar","E-mails do Mobi",btn("mailsettings","Configurar lembretes","calendar"))+item("agent","Provedor de IA",providerControls()))}
    ${group("Conta e dados",item("download","Backup completo",`<a class="btn" href="/api/backup" download>${I("download")} Exportar backup</a>`+btn("restore","Restaurar arquivo","upload"))+item("grid","Espaço de trabalho",btn("reset","Começar em branco","page","btn","blank")+btn("reset","Carregar exemplo","stack","btn","example"))+item("enter","Sessão local",btn("logout","Desconectar conta","arrow")))}
  </div>`;
}
function hitsView(hits) {
  return hits
    .map(
      (h) =>
        `<a class="result" href="#fonte/${encodeURIComponent(h.owner)}/${h.part}">${h.answer ? `<p>${esc(h.answer)}</p>` : ""}<b>${esc(h.title)}</b> · ${esc(h.loc)}<span class="sub">${esc(h.quote || h.text)}</span></a>`,
    )
    .join("");
}
const conversation = [];
let pendingQuestion = '', questionDraft = '';
function providerControls(){
  return '<span>'+esc(ai?.label || 'Consultando conexão…')+'</span>'+btn('provider',ai?.ready?'Trocar conexão':'Conectar provedor','agent')+(ai?.ready?btn('disconnect','Desconectar','close'):'');
}
let assistantTab="chat";
const assistantTabs=[["chat","Conversa"],["sources","Minhas fontes"],["plan","Propostas"]];
function agentView() {
  const connected=!!ai?.ready;
  const pose=pendingQuestion?3:assistantTab==="sources"?2:assistantTab==="plan"?1:conversation.length?5:connected?4:0;
  const line=pendingQuestion?"Estou pensando na sua pergunta…":assistantTab==="sources"?"Qual trecho das suas notas vamos recuperar?":assistantTab==="plan"?"Você confere a proposta antes de aplicar.":connected?"Estou ouvindo. O que vamos desenvolver?":"Conecte seu modelo para conversarmos aqui.";
  const tabButtons=assistantTabs.map(([key,name])=>`<button ${ds("assistanttab",key)} aria-pressed="${assistantTab===key}">${name}</button>`).join("");
  let body;
  if(assistantTab==="sources"){
    body=`<h2>Consultar o espaço</h2><form id="ask" class="agentForm"><label for="question">Pergunta sobre as fontes</label><textarea id="question" name="q" required placeholder="O que minhas anotações dizem sobre este assunto?"></textarea><small>${connected?"Sua pergunta e até cinco trechos encontrados serão enviados ao provedor.":"A busca consulta os documentos deste computador."}</small><div><button class="primary">Consultar fontes →</button></div></form><div id="reader" aria-live="polite">${agentReply?`<p class="note">${esc(agentReply.text)}</p>${hitsView(agentReply.hits)}`:""}</div>`;
  }else if(assistantTab==="plan"){
    body=`<h2>O que vamos organizar?</h2><p>Escolha uma ação para revisar o conteúdo e o destino.</p><div class="proposalTools">${connected?btn("interpret","Descrever pedido","agent"):""}${btn("plan","Criar página","page","btn","page")}${btn("plan","Registrar tarefa","task","btn","task")}${btn("plan","Organizar nota","text","btn","move")}</div>`;
  }else if(connected){
    body=`<h2>Conversa com Mobi</h2><div class="chatHistory" role="log" aria-live="polite">${conversation.map(m=>`<article class="${m.role}"><b>${m.role==="user"?"Você":"Mobi"}</b><p>${esc(m.content)}</p></article>`).join("")}${pendingQuestion?`<article class="user"><b>Você</b><p>${esc(pendingQuestion)}</p></article>`:""}</div><form id="conversation" class="agentForm"><label for="message">Mensagem para Mobi</label><textarea id="message" maxlength="12000" name="q" required placeholder="Me ajude a planejar minha próxima sessão…">${pendingQuestion?"":esc(questionDraft)}</textarea><small>O provedor recebe a mensagem e o histórico recente desta conversa.</small><div><button class="primary" ${pendingQuestion?"disabled":""}>Enviar mensagem →</button></div></form>`;
  }else{
    body=`<h2>Escolha seu provedor</h2><p>Conecte uma chave de API. Suas mensagens serão enviadas ao provedor escolhido.</p><div class="deskSetup"><label><select aria-label="Seu provedor" id="deskProvider">${opts(Object.keys(providers),"OpenAI")}</select></label>${btn("provider","Conectar provedor","agent","primary")}</div><div class="deskLocal">${I("files")}<span><button ${ds("assistanttab","sources")}>Consultar fontes locais</button> sem IA.</span></div>`;
  }
  return pageHead("Assistente de IA","agent")+`<section class="mobiDesktop"><aside class="deskPortrait" data-thinking="${!!pendingQuestion}"><h2>Mobi</h2><small class="deskStatus">${esc(ai?.label || "Consultando conexão…")}</small><p class="speech" role="status">${line}</p><div class="mobiFrame" data-arrive="${paintedRoute!==route}"><div class="mobiCutout">${mascot(pose)}</div></div></aside><div class="deskSurface"><div class="deskTabs">${tabButtons}</div><div class="deskBody">${body}</div>${connected?`<div class="deskConnections">${btn("provider","Trocar modelo","settings")}${btn("disconnect","Desconectar IA","close")}</div>`:""}</div></section>`;
}

const newRecordTitles = {Tarefa:"Nova tarefa", Projeto:"Novo projeto", Matéria:"Nova matéria", Ideia:"Nova ideia"};
function recordFormTitle(kind, editing) {
  return editing ? "Editar " + kind.toLocaleLowerCase("pt-BR") : newRecordTitles[kind];
}

function coverEditor(cover, title, kind) {
  const chosen = covers.some(([key]) => key === cover) ? cover : "nenhuma";
  const image = art(chosen);
  const caption = covers.find(([key]) => key === chosen)[1];
  const options = covers.map(([value, label]) => {
    const thumbnail = art(value);
    return `<label class="coverChoice" title="${esc(label)}"><input type="radio" name="cover" value="${value}" ${value === chosen ? "checked" : ""}><span>${thumbnail ? `<img src="${thumbnail}" alt="">` : I("close")}</span><span class="sr">${esc(label)}</span></label>`;
  }).join("");
  return `<section class="editorArtwork"><div class="draftPreview"><img alt="" ${image ? `src="${image}"` : "hidden"}><div><small data-preview-kind>${esc(kind)}</small><strong data-preview-title>${esc(title || "Sem título")}</strong></div></div><fieldset class="coverOptions"><legend>Capa <span data-cover-caption>${esc(caption)}</span></legend>${options}</fieldset></section>`;
}

function syncDraft() {
  const form = dlg.querySelector("form");
  const preview = form?.querySelector(".draftPreview");
  if (!preview) return;
  const value = form.elements.cover.value;
  const src = art(value);
  form.querySelector("[data-cover-caption]").textContent = covers.find(([key]) => key === value)?.[1] || "Sem capa";
  const img = preview.querySelector("img");
  img.hidden = !src;
  if (src && src !== img.getAttribute("src")) img.src = src;
  preview.querySelector("[data-preview-title]").textContent = form.elements.title.value.trim() || "Sem título";
  if (form.elements.group) {
    const kind = form.elements.group.value;
    preview.querySelector("[data-preview-kind]").textContent = kind;
    const editing = Boolean(form.querySelector('[data-act="delrecord"]'));
    dlg.querySelector("#modalTitle").textContent = recordFormTitle(kind, editing);
  }
}
dlg.addEventListener("input", syncDraft);
dlg.addEventListener("change", syncDraft);

function recordForm(key, defaults = {}, after) {
  const r = getRec(key) || Object.assign(defaultRec(), defaults);
  const properties = s.fields
    .map((f) =>
      f.type === "select" || f.type === "status"
        ? select(
            "v_" + f.id,
            f.name,
            [["", "Sem valor"], ...f.options],
            r.values[f.id],
          )
        : field(
            "v_" + f.id,
            f.name,
            r.values[f.id],
            f.type === "date" ? "date" : "text",
          ),
    )
    .join("");
  modal(
    recordFormTitle(r.group, Boolean(key)),
    coverEditor(r.cover, r.title, r.group) + field("title", "Título", r.title, "text", true) +
      select("group", "Tipo", groups, r.group) +
      field("date", "Prazo", r.date, "date") +
      select("status", "Status", statuses, r.status) +
      select("priority", "Prioridade", ["Normal", "Alta"], r.priority) +
      properties +
      (key ? `<a class="btn" href="/studio.html?record=${encodeURIComponent(key)}" target="_blank" rel="noopener">${I("board")} Abrir no estúdio</a>` : "") +
      (key ? btn("delrecord", "Excluir registro", "trash", "ghost", key) : ""),
    async (v) => {
      await commit((n) => {
        let obj = {
          ...r,
          title: v.title.trim(),
          group: v.group,
          date: v.date,
          status: v.status,
          priority: v.priority,
          cover: v.cover,
          values: Object.fromEntries(
            s.fields.map((f) => [f.id, v["v_" + f.id]]),
          ),
        };
        if (
          obj.group === "Matéria" &&
          n.fields.some((f) => f.id === "subject")
        ) {
          const f = n.fields.find((f) => f.id === "subject");
          const label = obj.values.subject || obj.title;
          if (!f.options.includes(label)) f.options.push(label);
          obj.values.subject = label;
        }
        if (obj.group==="Projeto") delete obj.projectId;
        else for (const child of n.records) if (child.projectId===key) delete child.projectId;
        if (key) n.records[n.records.findIndex((a) => a.id === key)] = obj;
        else n.records.push(obj);
        if (after) after(n, obj);
      });
      close();
      toast("Registro salvo.");
    },
  );
}
async function pageForm(key, parent) {
  const templates = key ? [] : await api("templates");
  const p = key
    ? getPage(key)
    : {
        id: id(),
        title: "",
        description: "",
        parent: parent || null,
        cover: "estufa",
        blocks: [],
      };
  let excluded = new Set([p.id]);
  for (let i = 0; i < s.pages.length; i++)
    for (const other of s.pages)
      if (excluded.has(other.parent)) excluded.add(other.id);
  modal(
    key ? "Página e aparência" : "Nova página",
    coverEditor(p.cover, p.title, "Página") + (!key
      ? select(
          "template",
          "Blocos iniciais",
          [["", "Página em branco"], ...templates.map((t) => [t.id, t.title])],
          "",
        )
      : "") +
      field("title", "Nome da página", p.title, "text", true) +
      area("description", "Descrição", p.description) +
      select("theme", "Tema do espaço", themes, s.theme) +
      (p.id !== "home"
        ? select(
            "parent",
            "Página superior",
            [
              ["", "Raiz do espaço"],
              ...s.pages
                .filter((x) => !excluded.has(x.id))
                .map((x) => [x.id, x.title]),
            ],
            p.parent || "",
          )
        : "") +
      (key
        ? field(
            "position",
            "Ordem no menu",
            s.pages
              .filter((x) => x.parent === p.parent)
              .findIndex((x) => x.id === p.id) + 1,
            "number",
          )
        : "") +
      (key && key !== "home"
        ? btn("deletepage", "Excluir página", "trash", "ghost", key)
        : ""),
    async (v) => {
      await commit((n) => {
        const model = templates.find((t) => t.id === v.template);
        const obj = {
          ...p,
          blocks: model ? model.blocks : p.blocks,
          title: v.title.trim(),
          description: v.description,
          cover: v.cover,
          parent: v.parent || null,
        };
        n.theme = v.theme;
        if (key) {
          n.pages = n.pages.filter((a) => a.id !== key);
          const sib = n.pages.filter((a) => a.parent === obj.parent);
          const before = sib[Math.max(0, Number(v.position) - 1)];
          n.pages.splice(
            before ? n.pages.indexOf(before) : n.pages.length,
            0,
            obj,
          );
        } else n.pages.push(obj);
      });
      close();
      if (!key) go(p.id);
    },
  );
  const picker = dlg.querySelector("[name=template]");
  if (picker)
    picker.onchange = () => {
      const t = templates.find((t) => t.id === picker.value);
      for (const k of ["title", "description"])
        dlg.querySelector("[name=" + k + "]").value =
          t?.[k] || "";
      picker.form.elements.cover.value = t?.cover || "nenhuma";
      syncDraft();
    };
}
function blockForm(key, choice) {
  const pg = getPage(route);
  if (!pg) return;
  const b = pg.blocks.find((z) => z.id === key);
  if (!b && !choice) {
    modal(
      "Adicionar bloco",
      contextCover(pg, "Página de destino") + Object.entries(kinds)
        .map(([k, v]) => btn("chooseblock", v, "plus", "btn", k))
        .join(""),
    );
    return;
  }
  const k = b?.kind || choice,
    conf = b || { id: id(), kind: k, width: "inteira", title: kinds[k] };
  const editable = ["text", "heading", "list", "check", "link"].includes(k);
  const needsSub = [
    "text",
    "heading",
    "list",
    "check",
    "link",
    "today",
    "deadlines",
    "sources",
    "calendar",
    "table",
  ].includes(k);
  modal(
    b ? "Configurar bloco" : "Novo bloco",
    contextCover(pg, "Página de destino") + field("title", "Título", conf.title, "text", true) +
      select(
        "width",
        "Largura",
        [
          ["inteira", "Linha inteira"],
          ["metade", "Meia linha"],
        ],
        conf.width,
      ) +
      (editable && k !== "heading"
        ? area(
            "text",
            k === "list" ? "Itens (um por linha)" : "Conteúdo",
            conf.text,
          )
        : "") +
      (k === "link"
        ? field("url", "Endereço do link", conf.url, "url", true)
        : "") +
      (k === "attachment"
        ? select(
            "file",
            "Arquivo importado",
            [
              ["", "Selecione um arquivo"],
              ...s.attachments.map((a) => [a.id, a.name]),
            ],
            conf.file,
          ) + btn("import", "Importar arquivo", "upload", "btn", conf.id)
        : "") +
      (needsSub
        ? field(
            "subject",
            "Matéria vinculada ou filtro de matéria",
            conf.subject,
          )
        : "") +
      (k === "today"
        ? select(
            "priority",
            "Filtro de prioridade",
            [["", "Todas"], "Normal", "Alta"],
            conf.priority,
          )
        : "") +
      (k === "table"
        ? select(
            "group",
            "Filtro de tipo",
            [["", "Todos"], ...groups],
            conf.group,
          ) +
          select(
            "sort",
            "Ordenação",
            [
              ["title", "Título"],
              ["date", "Prazo"],
              ["status", "Status"],
            ],
            conf.sort,
          )
        : "") +
      (["table", "projects", "subjects"].includes(k)
        ? select(
            "status",
            "Filtro de status",
            [["", "Todos"], ...statuses],
            conf.status,
          )
        : "") +
      (k === "calendar"
        ? select(
            "period",
            "Período",
            [
              ["month", "Mês"],
              ["week", "Semana"],
            ],
            conf.period,
          )
        : ""),
    async (v) => {
      if (k === "link" && !safeUrl(v.url))
        throw Error("Use um endereço HTTP ou HTTPS.");
      await commit((n) => {
        const blocks = n.pages.find((p) => p.id === route).blocks;
        const obj = { ...conf, ...v };
        if (b) blocks[blocks.findIndex((x) => x.id === b.id)] = obj;
        else blocks.push(obj);
      });
      close();
    },
  );
}
function confirmDo(title, message, action, label = "Confirmar") {
  modal(
    title,
    `<p class="hint">${esc(message)}</p>`,
    async () => {
      await action();
      close();
    },
    label,
  );
}
function cardForm(key, bid, position = {x:32,y:32}, initialText="") {
  const c = s.cards.find((x) => x.id === key) || {
    id: id(),
    board: bid,
    x: Math.max(0,position.x),
    y: Math.max(0,position.y),
    text: initialText,
    page: null,
    record: null,
  };
  const r = getRec(c.record);
  modal(
    key ? "Editar cartão" : "Novo cartão",
    `<div data-card-context>${contextCover(r || getPage(c.page), r ? "Registro vinculado" : "Página vinculada")}</div>` + (!r && (initialText || c.text.includes("\n")) ? `<label>Texto do cartão<textarea name="text" required>${esc(c.text)}</textarea></label>` : field(
      "text",
      r ? "Título da tarefa" : "Texto do cartão",
      r?.title || c.text,
      "text",
      true,
    )) +
      select(
        "page",
        "Link para página",
        [["", "Sem vínculo"], ...s.pages.map((p) => [p.id, p.title])],
        c.page || "",
      ) +
      (r
        ? field("date", "Prazo", r.date, "date") +
          select("status", "Status", statuses, r.status)
        : "") +
      field("x", "Posição horizontal", c.x, "number") +
      field("y", "Posição vertical", c.y, "number") +
      (key
        ? `<div class="tools">${r ? "" : btn("convert", "Transformar em tarefa", "task", "btn", key)}${c.page ? btn("openpage", "Abrir página", "arrow", "btn", c.page) : ""}${btn("delcard", "Excluir cartão", "trash", "ghost", key)}</div>`
        : ""),
    async (v) => {
      await commit((n) => {
        let obj = {
          ...c,
          text: r ? c.text : v.text,
          page: v.page || null,
          x: Number(v.x),
          y: Number(v.y),
        };
        if (r) {
          const rec = n.records.find((z) => z.id === r.id);
          Object.assign(rec, { title: v.text, date: v.date, status: v.status });
        }
        if (key) n.cards[n.cards.findIndex((z) => z.id === key)] = obj;
        else n.cards.push(obj);
      });
      close();
    },
  );
  const linkedPage = dlg.querySelector("[name=page]");
  linkedPage.addEventListener("change", () => {
    dlg.querySelector("[data-card-context]").innerHTML = contextCover(r || getPage(linkedPage.value), r ? "Registro vinculado" : "Página vinculada");
  });
}
function searchDialog() {
  if (!s || document.querySelector("dialog[open]")) return;
  setMenu(false);
  document.querySelector(".rangeBox:popover-open")?.hidePopover();
  const actions=[
    ["Nova atividade","plus","Abra o estúdio para criar uma tarefa com blocos.","datedtask",today(),"Estúdio","Tarefa"],
    ["Criar página","page","Comece em branco ou use um modelo.","newpage","","Central pessoal","Página"],
    ["Criar projeto","stack","Reúna tarefas, matéria e data de entrega.","newtask","Projeto","Projetos","Projeto"],
    ["Novo cartão","board","Adicione uma ideia ao Quadro livre.","addcard","free","Quadro livre","Cartão"],
    ["Filtrar prazos","calendar","Escolha um período na tabela de Atividades.","filterTasks","all","Atividades","Filtro"]
  ];
  const items=[
    ...actions.map(([title,icon,detail,action,key,subtitle,kind])=>({title,icon,detail,subtitle,
      details:[["Destino",subtitle],["Tipo",kind]],group:"Ações",run:()=>act(action,key).catch(report)})),
    ...[...toolsNav,["settings","Configurações","settings"]].map(([key,title,icon])=>({
      title,icon,group:"Ferramentas",subtitle:route===key?"Página atual":"Abrir ferramenta",detail:"Ir para "+title,run:()=>go(key)
    })),
    ...s.pages.map(p=>({title:p.title,group:"Páginas",icon:"page",detail:p.description||p.blocks.map(b=>b.title).join(" · ")||"Página em branco",run:()=>go(p.id)})),
    ...s.records.map(r=>({title:r.title,group:"Registros",icon:"task",subtitle:r.group+" · "+r.status,
      detail:[r.group,r.status,r.values.subject,r.date?fmt(date(r.date),{dateStyle:"long"}):"Sem prazo"].filter(Boolean).join(" · "),
      run:()=>act("record",r.id).catch(report)}))
  ];
  commandDialog({modal,close,esc,I,items,search:q=>api("search",{q}),openSource:sourceDialog});
}
function sourceDialog(key, part = 0) {
  const a = s.attachments.find((x) => x.id === key),
    p = s.pages.find((x) => x.blocks.some((b) => b.id === key)),
    b = p?.blocks.find((b) => b.id === key),
    c = s.cards.find((x) => x.id === key);
  if (a) {
    modal(
      a.name,
      `<div class="tools"><span class="badge">${esc(a.status)}</span><a class="btn" href="/api/file/${esc(key)}" download>Original ${I("download")}</a>${btn("replace", "Atualizar", "upload", "btn", key)}${btn("delsource", "Excluir", "trash", "ghost", key)}</div><p class="hint">${esc(a.message)}</p>` +
        a.chunks
          .map(
            (v, i) =>
              `<article class="box bodypad" id="chunk-${i}" tabindex="-1"><b>${esc(v.loc)}</b><p>${esc(v.text)}</p></article>`,
          )
          .join(""),
    );
    $(`#chunk-${Number(part)}`, dlg)?.focus();
    return;
  }
  if (b) {
    const txt = b.text || b.title,
      norm = txt.trim().replace(/\s+/g, " "),
      start = part * 780;
    const piece = norm.slice(start, start + 880);
    const excerpt =
      norm.length > 880
        ? '<article class="box bodypad"><b>Trecho · caractere ' +
          (start + 1) +
          "</b><p>" +
          esc(piece) +
          "</p></article>"
        : "";
    modal(
      b.title,
      excerpt +
        `<span class="badge">${esc(p.title)}</span><div class="note">${esc(b.text || b.title)}</div>${btn("gotoblock", "Abrir bloco na página", "arrow", "btn", key)}`,
    );
    return;
  }
  const level=(s.knowledgeLayouts||[]).find(l=>l.blocks.some(b=>b.id===key&&b.type==="text"));
  if(level){
    const note=level.blocks.find(b=>b.id===key);
    const url="/studio.html?"+new URLSearchParams({space:"brain",scope:level.scope,node:key});
    modal(level.title||"Segundo Cérebro",`<div class="note">${esc(note.text)}</div><a class="btn" href="${esc(url)}">Abrir no mapa</a>`);return;
  }
  const owner=s.records.find(r=>r.canvas?.nodes.some(n=>n.id===key && n.type==="text"));
  if (owner) {
    const node=owner.canvas.nodes.find(n=>n.id===key);
    modal(owner.title,`<div class="note">${esc(node.text)}</div><a class="btn" target="_blank" rel="noopener" href="/studio.html?record=${encodeURIComponent(owner.id)}&amp;node=${encodeURIComponent(key)}">Editar no estúdio</a>`);
    return;
  }
  if (c) {
    cardForm(c.id);
    return;
  }
  toast("Fonte removida.");
}
function cleanupCards(n, ids) {
  n.cards = n.cards.filter((c) => !ids.has(c.id));
  n.edges = n.edges.filter((e) => !ids.has(e.a) && !ids.has(e.b));
}

async function modelCheck() {
  ai = await api("model");
  if (["settings", "agent"].includes(route)) render();
}
async function diskDialog(action, replace, blockId) {
  const restore = action === "restore";
  modal(
    restore
      ? "Restaurar backup"
      : replace
        ? "Atualizar fonte"
        : "Importar fonte",
    `<label>${restore ? "Backup ZIP" : "Arquivo PDF, DOCX ou TXT"}<input id="uploadFile" type="file" required accept="${restore ? ".zip" : ".pdf,.docx,.txt"}"></label><p class="hint">${restore ? "Ao confirmar, este pacote substituirá o espaço atual. Exporte um backup para guardar uma cópia." : "O original e os trechos extraídos ficam neste computador."}</p>`,
    async () => {
      const file = $("#uploadFile").files[0];
      if (!file) throw Error("Escolha um arquivo.");
      const submit = $("#modalForm button.primary");
      submit.textContent = restore ? "Restaurando…" : "Processando…";
      processing = "Processando " + file.name + "…";
      try {
        const result = await api(restore ? "restore" : "import", file, {
          "X-Revision": String(rev),
          "X-Name": encodeURIComponent(file.name),
          ...(replace ? { "X-Replace": replace } : {}),
        });
        accept(result);
        agentReply = null;
        filters = {};
        close();
        if (restore) {
          go("home");
          render();
          toast("Backup restaurado.");
        } else {
          render();
          const a =
            s.attachments.find((x) => x.id === replace) || s.attachments.at(-1);
          if (blockId) {
            const pg = getPage(route),
              block = pg?.blocks.find((x) => x.id === blockId);
            await commit((n) => {
              const p = n.pages.find((x) => x.id === pg.id);
              if (block) p.blocks.find((x) => x.id === blockId).file = a.id;
              else
                p.blocks.push({
                  id: blockId,
                  title: a.name,
                  kind: "attachment",
                  width: "inteira",
                  file: a.id,
                });
            });
          }
          sourceDialog(a.id);
          toast("Importação concluída · " + a.status);
        }
      } finally {
        processing = "";
        render();
      }
    },
    restore ? "Restaurar espaço" : "Importar",
  );
}
function planForm(action) {
  const notes = s.pages.flatMap((p) =>
    p.blocks
      .filter((b) =>
        ["text", "heading", "list", "check", "link"].includes(b.kind),
      )
      .map((b) => [b.id, p.title + " / " + b.title]),
  );
  modal(
    "Preparar proposta",
    (action === "move"
      ? select("note", "Nota de origem", notes)
      : field(
          "title",
          action === "task" ? "Nome da tarefa" : "Nome da página",
          "",
          "text",
          true,
        )) +
      (action === "task" ? field("date", "Prazo", "", "date") : "") +
      select(
        "dest",
        "Página de destino",
        s.pages.map((p) => [p.id, p.title]),
        "home",
      ),
    async (v) => {
      const p = await api("propose", { rev, action, ...v });
      reviewPlan(p);
    },
    "Revisar proposta",
  );
}
function reviewPlan(p) {
  modal(
    "Revisar proposta",
    `<p class="bodypad box">${esc(p.summary)}</p><div class="actions">${btn("reject", "Rejeitar", "", "btn", p.id)}${btn("approve", "Aprovar alteração", "check", "primary", p.id)}</div>`,
  );
}
async function act(action, key, el) {
  const pg = getPage(route),
    b = pg?.blocks.find((x) => x.id === key);
  switch (action) {
    case "projectPhase":
      projectPhase=key||"";
      render();
      document.querySelector(".phaseTabs [aria-pressed=true]")?.focus({preventScroll:true});
      break;
    case "expandRail":
      document.body.classList.toggle("wideRail");
      rail();
      $(".railPin").focus({preventScroll:true});
      break;
    case "readingMark":
      await commit(n => { n.readingSource = n.readingSource === key ? "" : key; });
      break;
    case "logout":
      await api("auth/logout",{});
      notifyLogout();
      location.replace("/apresentacao");break;
    case "go":
      close();
      go(key);
      break;
    case "menu":
      setMenu(!document.body.classList.contains("menu"));
      break;
    case "plandate":
      selectedDays[key] = el.dataset.date;
      render();
      document.querySelector(`[data-act="plandate"][data-id="${CSS.escape(key)}"][aria-pressed="true"]`)?.focus({preventScroll:true});
      break;
    case "assistanttab": if($("#message") && !pendingQuestion) questionDraft=$("#message").value; assistantTab=key; render(); document.querySelector('.deskTabs [aria-pressed="true"]')?.focus({preventScroll:true}); break;
    case "mailsettings": {
      const prefs=await api("reminders");
      modal("E-mails do Mobi", `<p>Enviar para <strong>${esc(prefs.email)}</strong></p><label><input type="checkbox" name="deadlines" ${prefs.deadlines?"checked":""}> Lembrar atividades com prazo hoje ou amanhã</label><label><input type="checkbox" name="goals" ${prefs.goals?"checked":""}> Comemorar a meta diária de estudo</label><small>${prefs.configured?"O MOBIUS verifica os lembretes enquanto o servidor está aberto.":"Para ativar o envio, configure RESEND_API_KEY e MOBIUS_EMAIL_FROM no servidor e reinicie o MOBIUS. Você já pode salvar suas preferências."}</small>`, async v=>{await api("reminders",{deadlines:!!v.deadlines,goals:!!v.goals});close();toast("Preferências de e-mail salvas.");});
      break;
    }
    case "sourcekind": sourceKind=key; render(); document.querySelector(".libraryFilters [aria-pressed=true]")?.focus(); break;
    case "customizemobi": customizeMobi(); break;
    case "studysettings": studySettings(); break;
    case "focusmode":
    case "focusreset":
    case "focustoggle": {
      const current = focusState();
      if (action === "focusmode" && (current.mode === key || (key==="break" && !profile(s).pause))) break;
      const returningToFocus=current.mode==="break" && action==="focusmode" && key==="work";
      const startingNext=action==="focustoggle" && !current.remaining && (current.mode==="break" || !profile(s).pause);
      if(returningToFocus || startingNext){await commit(n=>nextFocus(n,startingNext),refreshClocks);break;}
      let mode = current.mode;
      let endsAt = 0;
      let remaining = current.remaining;
      if (action === "focusmode" || action === "focusreset") {
        if (action === "focusmode") mode = key === "break" ? "break" : "work";
        remaining = sessionSeconds(s,mode);
      } else if (!remaining) {
        mode = mode === "work" ? "break" : "work";
        remaining = sessionSeconds(s,mode);
        endsAt = Date.now() + remaining * 1000;
      } else if (!current.endsAt) endsAt = Date.now() + remaining * 1000;
      await commit(n => { finishSession(n); n.focusSession = {mode, remaining, endsAt}; },refreshClocks);
      document.querySelector(route==="study" ? `.studyTransport [data-act="${action}"]` : `#sidebar [data-act="${action}"][data-id="${key || ""}"]`)?.focus({preventScroll:true});
      break;
    }
    case "close":
      close();
      break;
    case "search":
      searchDialog();
      break;
    case "editmode":
      edit = !edit;
      render();
      break;
    case "theme":
      await commit((n) => (n.theme = key));
      break;
    case "provider":
      modal("Conectar provedor de IA",select("provider","Provedor",Object.keys(providers),$("#deskProvider")?.value || ai?.provider || "OpenAI")+'<label hidden data-custom-base>URL base HTTPS<input name="base" type="url" placeholder="https://provedor.com/v1"></label><label>Identificador do modelo<input name="model" required maxlength="160"></label><label>Chave de API<input type="password" name="key" required autocomplete="off" spellcheck="false"></label><p class="hint">A verificação envia uma mensagem curta ao modelo e pode consumir créditos. A chave fica na memória do servidor até você desconectar ou sair.</p>', async v=>{
        const submit=dlg.querySelector('[type=submit],.actions .primary'); submit.textContent="Verificando modelo…";
        try{ai=await api("provider",v);clearBoardExchange();conversation.length=0;questionDraft='';close();render();toast("Modelo verificado.");}
        finally{submit.textContent="Verificar e conectar";}
      }, "Verificar e conectar");
      { const list=dlg.querySelector('[name=provider]'), base=dlg.querySelector('[name=base]'), model=dlg.querySelector('[name=model]');
        const update=()=>{const custom=list.value==="Personalizado";base.parentElement.hidden=!custom;base.required=custom;model.placeholder=providers[list.value][1] || "Copie o identificador do painel do provedor";};
        list.onchange=update;update(); }

      break;
    case "disconnect":
      ai=await api("provider",{disconnect:true}); clearBoardExchange(); conversation.length=0; questionDraft=''; render(); break;
    case "model":
      await modelCheck();
      toast(ai.label);
      break;
    case "pageconfig":
      await pageForm(route);
      break;
    case "deletepage":
      if (key !== "home")
        confirmDo(
          "Excluir página",
          "Os blocos desta página serão removidos. As subpáginas passarão para o nível superior. Tarefas e anexos continuam na base.",
          async () => {
            const page = getPage(key),
              boards = new Set(
                page.blocks.filter((b) => b.kind === "board").map((b) => b.id),
              );
            await commit((n) => {
              n.pages = n.pages.filter((p) => p.id !== key);
              n.pages.forEach((p) => {
                if (p.parent === key) p.parent = page.parent;
              });
              cleanupCards(
                n,
                new Set(
                  n.cards.filter((c) => boards.has(c.board)).map((c) => c.id),
                ),
              );
              n.cards.forEach((c) => {
                if (c.page === key) c.page = null;
              });
            });
            go(page.parent || "home");
          },
          "Excluir",
        );
      break;
    case "newpage":
      await pageForm(null, key);
      break;
    case "homeTab":
      homeTab=key;
      render();
      $(".homeSections [aria-pressed=true]").focus({preventScroll:true});
      break;
    case "period":
      analysisPeriod=Number(key); render();
      document.querySelector('[data-act="period"][aria-pressed="true"]')?.focus({preventScroll:true});
      break;
    case "newtask":
      if (!["Projeto","Matéria"].includes(key)) {
        studio({group:key==="Ideia"?"Ideia":"Tarefa",date:key==="today"?today():""});
        break;
      }
      recordForm(null, {
        group: groups.includes(key) ? key : "Tarefa",
        date: key === "today" ? today() : "",
      });
      break;
    case "datedtask":
      studio({date:key});
      break;
    case "record":
      if (["Tarefa","Ideia"].includes(getRec(key)?.group)) studio({record:key});
      else recordForm(key);
      break;
    case "toggle":
      await commit((n) => {
        const r = n.records.find((x) => x.id === key);
        r.status = r.status === "Concluído" ? "A fazer" : "Concluído";
      });
      break;
    case "delrecord":
      confirmDo(
        "Excluir registro",
        "Cartões vinculados manterão o título como texto.",
        () =>
          commit((n) => {
            const r = getRec(key);
            for (const c of n.cards.filter((c) => c.record === key)) {
              c.record = null;
              c.text = r.title;
            }
            n.records = n.records.filter((x) => x.id !== key);
            for (const child of n.records) if(child.projectId===key) delete child.projectId;
          }),
        "Excluir",
      );
      break;
    case "subject": {
      const r = getRec(key),
        sub = r.values.subject || r.title;
      const records = s.records.filter(
        (z) => z.group === "Tarefa" && z.values.subject === sub,
      );
      modal(
        r.title,
        `<div class="tools">${btn("record", "Editar matéria", "edit", "btn", r.id)}</div><h3>Atividades e provas</h3>${records.map((t) => btn("record", t.title + " · " + (t.date || "Sem prazo"), "task", "btn", t.id)).join("") || empty("Sem atividades vinculadas.")}<h3>Notas vinculadas</h3>${sourceRows(false, sub)}`,
      );
      break;
    }
    case "duplicate": {
      const newId = id();
      await commit((n) => {
        const cp = structuredClone(pg);
        cp.id = newId;
        cp.title += " (cópia)";
        cp.blocks.forEach((b) => {
          const prev = b.id;
          b.id = id();
          if (b.kind === "board") {
            const map = {};
            for (const c of s.cards.filter((c) => c.board === prev)) {
              map[c.id] = id();
              n.cards.push({ ...c, id: map[c.id], board: b.id });
            }
            for (const e of s.edges.filter((e) => map[e.a] && map[e.b]))
              n.edges.push({ id: id(), a: map[e.a], b: map[e.b] });
          }
        });
        n.pages.push(cp);
      });
      go(newId);
      break;
    }
    case "block":
      blockForm(key);
      break;
    case "chooseblock":
      blockForm(null, key);
      break;
    case "blockup":
    case "blockdown":
      await commit((n) => {
        const blocks = n.pages.find((x) => x.id === route).blocks,
          i = blocks.findIndex((b) => b.id === key),
          j = i + (action === "blockup" ? -1 : 1);
        if (j >= 0 && j < blocks.length)
          [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      });
      break;
    case "removeblock":
      confirmDo(
        "Remover bloco",
        "Remover esta seção e os cartões contidos nela?",
        () =>
          commit((n) => {
            const p = n.pages.find((x) => x.id === route);
            p.blocks = p.blocks.filter((b) => b.id !== key);
            cleanupCards(
              n,
              new Set(n.cards.filter((c) => c.board === key).map((c) => c.id)),
            );
          }),
        "Remover",
      );
      break;
    case "field":
      modal(
        "Nova propriedade",
        field("name", "Nome", "", "text", true) +
          select("type", "Tipo", [
            ["text", "Texto"],
            ["date", "Data"],
            ["status", "Status"],
            ["select", "Seleção"],
          ]) +
          field("options", "Opções de seleção, separadas por vírgula"),
        async (v) => {
          const options =
            v.type === "status"
              ? statuses
              : v.options
                  .split(",")
                  .map((o) => o.trim())
                  .filter(Boolean);
          if (v.type === "select" && !options.length)
            throw Error("Informe ao menos uma opção.");
          await commit((n) =>
            n.fields.push({ id: id(), name: v.name, type: v.type, options }),
          );
          close();
        },
      );
      break;
    case "advanced": {
      const f = filterProps(b || { id: key });
      modal(
        "Filtrar registros",
        select(
          "prop",
          "Propriedade",
          [["", "Todas"], ...s.fields.map((x) => [x.id, x.name])],
          f.prop,
        ) +
          field("value", "Valor contém", f.value) +
          field("term", "Pesquisar nos registros", f.term),
        async (v) => {
          await setFilter(key, v);
          close();
        },
      );
      break;
    }
    case "filterTasks":
      if(route!=="tasks"){
        window.addEventListener("hashchange",()=>act("dateRange","all").catch(report),{once:true});
        go("tasks");
        break;
      }
      // Already on the table.
    case "dateRange":
      pickRange({trigger:el||document.querySelector('[data-act="dateRange"][data-id="'+CSS.escape(key)+'"]'), I, title:key==="sessions"?"Filtrar sessões":"Filtrar prazos", range:filters[key]?.range, apply(range){
        // A period is temporary even for a saved custom table.
        filters[key]={...filters[key],range};
        render();
        document.querySelector('[data-act="dateRange"][data-id="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
      }});
      break;
    case "clearRecords":
      await setFilter("all",{group:"",status:"",subject:"",prop:"",value:"",term:"",range:null});
      document.querySelector('[data-filter=group]')?.focus({preventScroll:true});
      break;
    case "tableview":
      await setFilter(key, {display: el.dataset.display});
      document.querySelector(`[data-act="tableview"][data-id="${CSS.escape(key)}"][aria-pressed="true"]`)?.focus({preventScroll:true});
      break;
    case "caljump": choosePeriod(key); break;
    case "calnow":
    case "calnext":
    case "calprev":
    case "calperiod": {
      const cfg = months[key] || {},
        d = date(cfg.anchor || today()),
        period = cfg.period || b?.period || "month";
      if (action === "calperiod")
        cfg.period = period === "week" ? "month" : "week";
      else if (action === "calnow") cfg.anchor = today();
      else {
        const sign = action === "calprev" ? -1 : 1;
        if (period === "week") cfg.anchor = iso(shift(d, 7 * sign));
        else
          cfg.anchor = iso(new Date(d.getFullYear(), d.getMonth() + sign, 1));
      }
      cfg.selected = cfg.anchor || today();
      months[key] = cfg;
      render();
      break;
    }
    case "agendaDay":
      months.agenda={anchor:key,selected:key,period:"week"}; go("agenda"); break;
    case "calday":
      months[key] = {...months[key], selected:el.dataset.date};
      render();
      document.querySelector(`[data-act="calday"][data-id="${CSS.escape(key)}"][aria-pressed="true"]`)?.focus({preventScroll:true});
      break;
    case "zoomin":
    case "zoomout":
      zooms[key] = Math.max(
        0.5,
        Math.min(2, (zooms[key] || 1) + (action === "zoomin" ? 0.25 : -0.25)),
      );
      render();
      break;
    case "boardReply": {
      if(!boardCanSave)return;
      const view=$(".boardview");
      const scale=zooms.free||1;
      cardForm(null,"free",{x:Math.round((view.scrollLeft+view.clientWidth/2)/scale-98),y:Math.round((view.scrollTop+view.clientHeight/2)/scale)},boardAnswer);
      break;
    }
    case "addcard":
      cardForm(null, key);
      break;
    case "card":
      cardForm(key);
      break;
    case "openpage":
      close();
      go(key);
      break;
    case "convert": {
      const c = s.cards.find((x) => x.id === key);
      recordForm(
        null,
        { title: c.text },
        (n, r) => (n.cards.find((x) => x.id === key).record = r.id),
      );
      break;
    }
    case "delcard":
      confirmDo(
        "Excluir cartão",
        "O cartão e suas conexões serão removidos. A tarefa vinculada continua na base.",
        () => commit((n) => cleanupCards(n, new Set([key]))),
        "Excluir",
      );
      break;
    case "connect": {
      const cards = s.cards.filter((c) => c.board === key),
        opt = cards.map((c) => [c.id, getRec(c.record)?.title || c.text]);
      const edges = s.edges.filter((e) => cards.some((c) => c.id === e.a));
      if (cards.length < 2) {
        toast("Crie dois cartões para conectá-los.");
        break;
      }
      modal(
        "Conexões do quadro",
        select("a", "Primeiro cartão", opt, opt[0][0]) +
          select("b", "Segundo cartão", opt, opt[1][0]) +
          edges
            .map((e) =>
              btn(
                "deledge",
                "Remover: " +
                  opt.find((o) => o[0] === e.a)[1] +
                  " ↔ " +
                  opt.find((o) => o[0] === e.b)[1],
                "trash",
                "ghost",
                e.id,
              ),
            )
            .join(""),
        async (v) => {
          if (
            v.a === v.b ||
            edges.some(
              (e) => [e.a, e.b].includes(v.a) && [e.a, e.b].includes(v.b),
            )
          )
            throw Error("Escolha dois cartões diferentes e ainda sem conexão.");
          await commit((n) => n.edges.push({ id: id(), ...v }));
          close();
        },
        "Conectar",
      );
      break;
    }
    case "deledge":
      await commit((n) => (n.edges = n.edges.filter((e) => e.id !== key)));
      close();
      break;
    case "source":
    case "hit":
      sourceDialog(key, Number(el.dataset.part || 0));
      break;
    case "gotoblock": {
      const p = s.pages.find((p) => p.blocks.some((b) => b.id === key));
      close();
      go(p.id);
      setTimeout(() => {
        const e = document.querySelector(`[data-blockid="${CSS.escape(key)}"]`);
        e?.scrollIntoView({ block: "center" });
        e?.querySelector("button")?.focus({ preventScroll: true });
      }, 30);
      break;
    }
    case "import":
    case "replace":
    case "restore":
      await diskDialog(
        action,
        action === "replace" ? key : null,
        action === "import" ? key : null,
      );
      break;
    case "delsource":
      confirmDo(
        "Excluir fonte",
        "Excluir o original, seus trechos e os vínculos com blocos?",
        async () => {
          await commit((n) => {
            for(const level of n.knowledgeLayouts||[]){
              const removed=new Set(level.blocks.filter(b=>b.file===key).map(b=>b.id));
              level.blocks=level.blocks.filter(b=>!removed.has(b.id));
              level.links=level.links.filter(e=>!removed.has(e.a)&&!removed.has(e.b));
            }
            n.attachments = n.attachments.filter((a) => a.id !== key);
            for (const record of n.records) {
              if (!record.canvas) continue;
              const removed=new Set(record.canvas.nodes.filter(node=>node.type==="file" && node.file===key).map(node=>node.id));
              record.canvas.nodes=record.canvas.nodes.filter(node=>!removed.has(node.id));
              record.canvas.edges=record.canvas.edges.filter(edge=>!removed.has(edge.a) && !removed.has(edge.b));
            }
            for (const p of n.pages)
              for (const b of p.blocks) if (b.file === key) b.file = "";
          });
          agentReply = null;
        },
        "Excluir",
      );
      break;
    case "plan":
      planForm(key);
      break;
    case "interpret":
      modal(
        "Descrever alteração",
        area("q", "O que deseja criar ou organizar?") + '<p class="hint">O provedor receberá o pedido, os títulos e identificadores de páginas e notas para preparar a proposta.</p>',
        async (v) => {
          if (!v.q.trim()) throw Error("Descreva a alteração.");
          reviewPlan(await api("interpret", { rev, ...v }));
        },
        "Gerar proposta",
      );
      break;
    case "reject":
    case "approve":
      accept(
        await api("decision", { rev, id: key, approve: action === "approve" }),
      );
      close();
      render();
      toast(
        action === "approve" ? "Alteração aplicada." : "Proposta rejeitada.",
      );
      break;
    case "reset":
      confirmDo(
        key === "blank" ? "Começar em branco" : "Carregar exemplo",
        "Isso substituirá o conteúdo atual. Exporte um backup se desejar guardá-lo.",
        async () => {
          accept(await api("reset", { rev, blank: key === "blank" }));
          filters = {};
          months = {};
          agentReply = null;
          go("home");
          render();
        },
        "Substituir espaço",
      );
      break;
  }
}
async function setFilter(key, values) {
  const pg = getPage(route);
  if (pg?.blocks.some((b) => b.id === key)) {
    await commit((n) =>
      Object.assign(
        n.pages.find((p) => p.id === route).blocks.find((b) => b.id === key),
        values,
      ),
    );
  } else {
    filters[key] = { ...filters[key], ...values };
    render();
  }
}
function report(e) {
  const err = dlg.open && $(".formErr", dlg);
  if (err) err.textContent = e.message;
  else toast(e.message);
}
document.addEventListener("click", (e) => {
  if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
    return;
  }
  const el = e.target.closest("[data-act]");
  if (el) {
    if (el.tagName.toLowerCase() === "a") e.preventDefault();
    if (el.matches(".card") && (performance.now() < skipClick || e.target.closest(".nodeHandle"))) return;
    act(el.dataset.act, el.dataset.id, el).catch(report);
  }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.recordStatus) {
    const key = el.dataset.recordStatus;
    setRecordStatus(key, el.value).then(() => {
      const block = document.querySelector(`[data-record-status="${CSS.escape(key)}"]`);
      if (block) block.focus({preventScroll:true});
    }).catch(error => { render(); report(error); });
    return;
  }
  if (el.dataset.filter)
    setFilter(el.dataset.view, { [el.dataset.filter]: el.value }).catch(report);
  if (el.dataset.check)
    commit(
      (n) =>
        (n.pages
          .find((p) => p.id === route)
          .blocks.find((b) => b.id === el.dataset.check).checked = el.checked),
    ).catch(report);
});
let draggedRecord = null;
document.addEventListener("dragstart", e => {
  const card = e.target.closest("[data-record-card]");
  if (!card || !e.dataTransfer) return;
  if (e.target.closest("select")) { e.preventDefault(); return; }
  draggedRecord = card.dataset.recordCard;
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", draggedRecord);
});
document.addEventListener("dragover", e => {
  const lane = e.target.closest("[data-lane]");
  if (!lane || !draggedRecord) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  document.querySelectorAll(".dropTarget").forEach(el => el.classList.toggle("dropTarget", el === lane));
  lane.classList.add("dropTarget");
});
function endRecordDrag() {
  draggedRecord = null;
  document.querySelectorAll(".dropTarget").forEach(el => el.classList.remove("dropTarget"));
}
document.addEventListener("dragend", endRecordDrag);
document.addEventListener("drop", e => {
  const lane = e.target.closest("[data-lane]");
  if (!lane || !draggedRecord) return;
  e.preventDefault();
  setRecordStatus(draggedRecord,lane.dataset.lane).catch(report);
  endRecordDrag();
});
document.addEventListener("input",e=>{if(e.target.id==="boardPrompt")boardDraft=e.target.value;});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target,
    v = Object.fromEntries(new FormData(f)),
    submit = f.querySelector("[type=submit],button:not([type])");
  if (submit) submit.disabled = true;
  try {
    if (f.id === "modalForm" && dialogSave) await dialogSave(v);
    else if (f.dataset.quick) {
      modal(
        "Captura rápida",
        field("title", "Título", v.title, "text", true) +
          select("group", "Salvar como", groups, "Ideia") +
          field("date", "Prazo opcional", "", "date"),
        async (data) => {
          await commit((n) =>
            n.records.push({
              ...defaultRec(data.title.trim(), data.group),
              date: data.date,
            }),
          );
          close();
          toast("Captura salva na base de registros.");
        },
        "Salvar captura",
      );
    } else if(f.id==="boardAsk"){
      const q=v.q.trim();
      if(!q || boardPending)return;
      const current=ai;
      boardQuestion=q; boardDraft=""; boardHits=[]; boardPending=true; boardCanSave=false;
      refreshCompanion();
      try{
        if(ai?.ready){
          boardAnswer=(await api("ask",{mode:"chat",q,history:[]})).text;
          boardCanSave=Boolean(boardAnswer);
        }
        else {
          boardHits=(await api("search",{q})).slice(0,3);
          boardAnswer=boardHits.length?"Encontrei estes trechos nas suas fontes.":"Não encontrei esse termo. Tente outra palavra ou conecte uma IA.";
        }
      } catch(err){boardAnswer=err.message; boardDraft=q;}
      finally{
        if(ai!==current)clearBoardExchange();
        boardPending=false;
        refreshCompanion();
      }
    } else if(f.id==="conversation"){
      if(pendingQuestion)return;
      const current=ai; pendingQuestion=v.q; questionDraft=v.q; render();
      try{
        const reply=await api("ask",{mode:"chat",q:v.q,history:conversation.slice(-12).map(m=>({...m,content:m.content.slice(0,12000)}))});
        if(ai===current){conversation.push({role:"user",content:v.q},{role:"assistant",content:reply.text}); questionDraft='';}
      } finally {pendingQuestion=''; if(route==='agent'){render(); $('#message')?.focus();}}
    } else if (f.id === "ask") {
      $("#reader").textContent = "Consultando as fontes locais…";
      agentReply = await api("ask", v);
      if (route === "agent") render();
    }
  } catch (err) {
    report(err);
  } finally {
    if (submit) submit.disabled = false;
  }
});
let drag = null,
  skipClick = 0;
let connection;
let cut;

function intersects(a,b,c,d) {
  const turn = (p,q,r) => (q.x-p.x)*(r.y-p.y) - (q.y-p.y)*(r.x-p.x);
  return turn(a,b,c)*turn(a,b,d)<0 && turn(c,d,a)*turn(c,d,b)<0;
}

function canvasPoint(event, layer) {
  const bounds = layer.getBoundingClientRect();
  const zoom = zooms[layer.closest(".boardview").dataset.board] || 1;
  return {x:clamp((event.clientX - bounds.left) / zoom), y:clamp((event.clientY - bounds.top) / zoom)};
}
function addAtPoint(event) {
  if (connection || drag || performance.now() < skipClick || dlg.open || event.target.closest("button")) return;
  const layer = event.target.closest(".boardinner");
  if (layer) cardForm(null,layer.closest(".boardview").dataset.board,canvasPoint(event,layer));
}
document.addEventListener("dblclick", addAtPoint);
document.addEventListener("pointerdown", (e) => {
  document.body.classList.add("pointerInput");
  const canvas = e.target.closest(".boardinner");
  if (canvas && !e.target.closest("[data-card]") && e.shiftKey && e.button === 0) {
    const segment = document.createElementNS("http://www.w3.org/2000/svg","line");
    const start = canvasPoint(e,canvas);
    for (const end of [1,2]) {
      segment.setAttribute("x"+end,start.x);
      segment.setAttribute("y"+end,start.y);
    }
    segment.setAttribute("class","cutPreview");
    canvas.querySelector(".wires").append(segment);
    cut = {canvas,start,segment,pointer:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  const el = e.target.closest(".card[data-card]");
  if (!el || e.button !== 0) return;
  const c = s.cards.find((k) => k.id === el.dataset.card);
  const view = el.closest(".boardview");
  if (e.target.closest(".nodeHandle")) {
    const layer = view.querySelector(".boardinner");
    const line = document.createElementNS("http://www.w3.org/2000/svg","line");
    const start = canvasPoint(e,layer);
    line.setAttribute("class","wirePreview");
    for (const end of [1,2]) {
      line.setAttribute("x"+end,start.x);
      line.setAttribute("y"+end,start.y);
    }
    view.querySelector(".wires").append(line);
    connection = {source:c,layer,line,pointer:e.pointerId};
    el.setPointerCapture(e.pointerId);
    return;
  }
  drag = {
    el,
    c,
    view,
    px: e.clientX,
    py: e.clientY,
    x: c.x,
    y: c.y,
    zoom: zooms[c.board] || 1,
    sl: view.scrollLeft,
    st: view.scrollTop,
    wires: [...view.querySelectorAll(`line[data-from="${CSS.escape(c.id)}"],line[data-to="${CSS.escape(c.id)}"]`)],
    moved: false,
  };
  el.setPointerCapture(e.pointerId);
});
const clamp = (x) => Math.max(0, Math.min(4000, Math.round(x)));
document.addEventListener("pointermove", (e) => {
  if (cut?.pointer === e.pointerId) {
    const p = canvasPoint(e,cut.canvas);
    cut.segment.setAttribute("x2",p.x);
    cut.segment.setAttribute("y2",p.y);
    return;
  }
  if (connection?.pointer === e.pointerId) {
    const point = canvasPoint(e,connection.layer);
    connection.line.setAttribute("x2",point.x);
    connection.line.setAttribute("y2",point.y);
    return;
  }
  if (!drag) return;
  const d = drag,
    dx = e.clientX - d.px,
    dy = e.clientY - d.py;
  if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
  d.moved = true;
  d.x = clamp(d.c.x + dx / d.zoom);
  d.y = clamp(d.c.y + dy / d.zoom);
  d.el.style.transform = `translate(${d.x - d.c.x}px,${d.y - d.c.y}px)`;
  for (const line of d.wires) {
    const end = line.dataset.from === d.c.id ? "1" : "2";
    line.setAttribute("x" + end, String(d.x + 95));
    line.setAttribute("y" + end, String(d.y + 45));
  }
});
async function moveCard(c, x, y, sl, st) {
  await commit((n) =>
    Object.assign(
      n.cards.find((z) => z.id === c.id),
      { x, y },
    ),
  );
  const el = document.querySelector(`[data-card="${CSS.escape(c.id)}"]`);
  if (el) {
    const v = el.closest(".boardview");
    v.scrollTo(sl, st);
    el.focus({ preventScroll: true });
    if (x !== c.x || y !== c.y)
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}
document.addEventListener("pointerup", (event) => {
  if (cut?.pointer === event.pointerId) {
    const {canvas,start,segment} = cut;
    cut = null;
    segment.remove();
    skipClick = performance.now() + 350;
    const end = canvasPoint(event,canvas);
    const crossed = [...canvas.querySelectorAll("line[data-edge]")].filter(line =>
      intersects(start,end,{x:line.x1.baseVal.value,y:line.y1.baseVal.value},{x:line.x2.baseVal.value,y:line.y2.baseVal.value}));
    if (crossed.length) {
      const ids = new Set(crossed.map(line => line.dataset.edge));
      confirmDo("Remover conexões", "Conexões selecionadas: " + ids.size + ". Os cartões continuam no quadro.",
        () => commit(n => { n.edges = n.edges.filter(edge => !ids.has(edge.id)); }), "Remover");
    }
    return;
  }
  if (connection?.pointer === event.pointerId) {
    const {source,line} = connection;
    line.remove();
    connection = null;
    skipClick = performance.now() + 350;
    const targetId = document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-card]")?.dataset.card;
    const target = s.cards.find(card => card.id === targetId);
    if (target && target.board === source.board && target.id !== source.id) {
      if (s.edges.some(edge => [edge.a,edge.b].includes(source.id) && [edge.a,edge.b].includes(target.id))) {
        toast("Esses cartões já estão conectados.");
      } else {
        commit(n => n.edges.push({id:id(), a:source.id, b:target.id})).then(()=>toast("Conexão criada.")).catch(report);
      }
    }
    return;
  }
  const d = drag;
  drag = null;
  if (d?.moved) {
    skipClick = performance.now() + 400;
    moveCard(d.c, d.x, d.y, d.sl, d.st).catch(e => { render(); report(e); });
  }
});
document.addEventListener("pointercancel", () => {
  cut?.segment.remove();
  cut = null;
  connection?.line.remove();
  connection = null;
  if (drag) render();
  drag = null;
});
document.addEventListener("keydown", (e) => {
  document.body.classList.remove("pointerInput");
  if(document.querySelector('#mobiShop[open]'))return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if(dlg.open && $("#find",dlg))close(); else searchDialog();
    return;
  }
  if (e.key === "Escape" && !dlg.open && document.body.classList.contains("menu"))
    setMenu(false);
  if (e.key === "Tab" && !dlg.open && document.body.classList.contains("menu")) {
    const controls = [...document.querySelectorAll("#sidebar button:not([disabled])")].filter(b=>b.getClientRects().length);
    if (e.shiftKey && e.target === controls[0]) {
      e.preventDefault(); controls.at(-1).focus();
    } else if (!e.shiftKey && e.target === controls.at(-1)) {
      e.preventDefault(); controls[0].focus();
    }
  }
  const el = e.target.closest(".card[data-card]");
  if (
    !el ||
    !["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)
  )
    return;
  e.preventDefault();
  const c = s.cards.find((c) => c.id === el.dataset.card),
    v = el.closest(".boardview"),
    step = e.shiftKey ? 50 : 10;
  moveCard(
    c,
    clamp(c.x + ({ ArrowLeft: -step, ArrowRight: step }[e.key] || 0)),
    clamp(c.y + ({ ArrowUp: -step, ArrowDown: step }[e.key] || 0)),
    v.scrollLeft,
    v.scrollTop,
  ).catch(report);
});
function fromHash(focusMain = true) {
  const hash = location.hash.slice(1);
  if(hash==="brain"){location.replace("/studio.html?space=brain&view=network");return;}
  if (hash.startsWith("fonte/")) {
    const [, owner, part] = hash.split("/");
    route = "sources";
    render();
    sourceDialog(owner, Number(part) || 0);
    return;
  }
  close();
  if (hash.startsWith("registro/") && getRec(hash.slice(8))) {
    route="tasks"; render(); recordForm(hash.slice(8)); return;
  }
  const legacy = /^composicao\/(\d+)$/.exec(hash);
  if (legacy || hash === "composicoes") {
    const old = Number(legacy?.[1]);
    const routes = {2:"projects",4:"studies",7:"agenda",8:"agenda",11:"agenda",13:"tasks",14:"studies",15:"sources",16:"agenda",19:"projects",20:"sources",22:"projects",23:"projects",24:"free",25:"free",26:"free",27:"free"};
    route = routes[old] || "home";
    history.replaceState(null, "", "#" + route);
  } else route = hash || "home";
  edit = false;
  render();
  if (focusMain) $("#main").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", fromHash);
const updateChannel=new BroadcastChannel("mobius-updates");
let pendingRefresh=false;
async function refreshAfterEdit() {
  if (!s || !pendingRefresh || busy || dlg.open || document.activeElement?.matches("input,textarea,select")) return;
  const latest=await api("state");
  if (busy || dlg.open) return;
  pendingRefresh=false;
  if (latest.rev>rev) {accept(latest); render();}
}
updateChannel.onmessage=()=>{pendingRefresh=true; refreshAfterEdit().catch(report);};
window.addEventListener("focus",()=>refreshAfterEdit().catch(report));
document.addEventListener("focusout",()=>{if(pendingRefresh)setTimeout(()=>refreshAfterEdit().catch(report),0);});
dlg.addEventListener("close",()=>refreshAfterEdit().catch(report));
async function start() {
  const [workspace,model]=await Promise.all([api("state"),api("model").catch(()=>null)]);
  accept(workspace);
  ai=model;
  fromHash(false);
  if(new URLSearchParams(location.search).has('loja')){
    history.replaceState(null,'',location.pathname+location.hash);
    customizeMobi();
  }
}
start().catch(
  (e) => ($("#main").textContent = "Falha ao abrir o espaço: " + e.message),
);
