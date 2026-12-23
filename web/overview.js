export function visualWorkspace(state,{esc,I,btn,art,iso,shift}) {
  const tasks=state.records.filter(r=>r.group==="Tarefa");
  const projects=state.records.filter(r=>r.group==="Projeto");
  const projectById=new Map(projects.map(r=>[r.id,r]));
  const areaOf=r=>projectById.get(r.projectId)?.values.subject || r.values.subject || (r.group==="Matéria"?r.title:"") || "";
  const blocks=state.pages.flatMap(p=>p.blocks.filter(b=>["text","heading","check","list","link","attachment"].includes(b.kind)).map(b=>({b,p})));
  const areas=[...new Set([...state.records.map(areaOf),...blocks.map(({b})=>b.subject||"")].filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  function indicators() {
    const open=tasks.filter(r=>r.status!=="Concluído");
    const due=open.filter(r=>r.date && r.date<iso(new Date()));
    const files=state.attachments.length;
    return `<div class="metricStrip">${[
      ["tasks","task",open.length,"Tarefas abertas"],["projects","stack",projects.filter(r=>r.status!=="Concluído").length,"Projetos ativos"],
      ["agenda","calendar",due.length,"Prazos vencidos"],["sources","files",files,"Arquivos locais"]
    ].map(([id,icon,total,label])=>`<button data-act="go" data-id="${id}"><span>${I(icon)} ${label}</span><strong>${total}</strong>${I("diagonal")}</button>`).join("")}</div>`;
  }
  function analytics(period) {
    const dates=Array.from({length:period},(_,i)=>iso(shift(new Date(),i)));
    const topics=(areas.length?areas:[""]).filter(name=>tasks.some(r=>areaOf(r)===name));
    if(tasks.some(r=>!areaOf(r))&&!topics.includes(""))topics.push("");
    const days=dates.map(d=>tasks.filter(r=>r.date===d));
    const max=Math.max(1,...days.map(day=>day.length));
    const pretty=d=>d.slice(8)+"/"+d.slice(5,7);
    const points=days.map((day,i)=>[12+i*396/(period-1),82-70*day.length/max]);
    const path=points.map(([x,y],i)=>(i?"L":"M")+x+","+y).join(" ");
    const cells=topics.slice(0,4).map(name=>`<div class="heatRow"><span title="${esc(name)}">${esc(name||"Sem assunto")}</span>${days.map((records,i)=>{const n=records.filter(r=>areaOf(r)===name).length;return `<i title="${pretty(dates[i])} · ${n} tarefas" style="--intensity:${n?Math.min(100,30+n*23):0}%"></i>`;}).join("")}</div>`).join("");
    return `<section class="analyticsPanel"><div class="analyticsHead"><h2>Distribuição de prazos</h2><div>${[7,14,30].map(n=>`<button data-act="period" data-id="${n}" aria-pressed="${n===period}">${n} dias</button>`).join("")}</div></div><div class="analysisGrid"><div class="trend"><div><strong>${days.reduce((n,d)=>n+d.length,0)}</strong> tarefas no período</div><svg viewBox="0 0 420 90" preserveAspectRatio="none" role="img" aria-label="${esc(days.map((d,i)=>pretty(dates[i])+": "+d.length).join(", "))}"><path d="M12 82H408 M12 48H408 M12 12H408" class="guides"/><path d="${path} L408,82 H12 Z" class="areaFill"/><path d="${path}" class="series"/>${points.filter((_,i)=>days[i].length).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</svg><small>${pretty(dates[0])}<span>${pretty(dates.at(-1))}</span></small></div><div class="heat" style="--days:${period}"><h3>Carga por assunto</h3>${cells||"<p>Nenhuma tarefa com assunto no espaço.</p>"}<small>Menos <i></i><i></i><i></i> Mais</small></div></div></section>`;
  }
  function timeline() {
    const dated=tasks.filter(r=>r.date && r.date>=iso(new Date()) && r.status!=="Concluído").sort((a,b)=>a.date.localeCompare(b.date));
    const dates=[...new Set(dated.map(r=>r.date))].slice(0,5);
    return `<section class="scheduleBand"><h2>Linha do tempo</h2><div>${dates.map(d=>`<section><small>${esc(new Date(d+"T12:00:00").toLocaleDateString("pt-BR",{day:"numeric",month:"short"}))}</small>${dated.filter(r=>r.date===d).map(r=>`<button data-act="record" data-id="${esc(r.id)}">${esc(r.title)}</button>`).join("")}</section>`).join("")||'<p class="empty">Nenhum prazo futuro.</p>'}</div></section>`;
  }
  return {indicators,analytics,timeline};
}
