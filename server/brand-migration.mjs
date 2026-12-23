// Update the untouched demonstration content shipped in 0.4. A user's records retain their IDs.
import { workspace } from './seed.mjs';
const titles = {
  "t1": "Revisar anotações de botânica",
  "t2": "Esboçar o atlas visual",
  "t4": "Entrega do atlas botânico",
  "t5": "Seminário de design",
  "t6": "Prova de geometria",
  "p1": "Atlas botânico",
  "p2": "Paisagens e formas",
  "p3": "Geometria orbital",
  "sp1": "Botânica",
  "sp2": "Design",
  "sp3": "Matemática"
};
const subjects = new Map([['Botânica','Pessoal'],['Design','Trabalho'],['Matemática','Estudos']]);
const demoNotes = [["Ciclo das samambaias","As samambaias se reproduzem por esporos. Os soros, agrupados na face inferior das folhas, abrigam os esporângios."],["Pesquisa visual","O atlas reúne estudos de textura, proporção e repetição de formas na natureza."]];
export function updateDemo(state) {
  if(state.brandEdition===1)return false;
  const demo=workspace();
  for(const r of state.records) {
    const sample=demo.records.find(item=>item.id===r.id);
    if(!sample || r.title!==titles[r.id] || r.canvas || r.projectId || r.group!==sample.group)continue;
    if(subjects.get(r.values.subject)!==sample.values.subject || r.priority!==sample.priority || r.status!==sample.status || r.values.progress!==sample.values.progress || r.cover!==sample.cover)continue;
    r.title=sample.title;r.values.subject=sample.values.subject;
    if(sample.projectId && state.records.some(p=>p.id===sample.projectId&&p.group==='Projeto'))r.projectId=sample.projectId;
  }
  const home=state.pages.find(p=>p.id==='home');
  if(home?.cover==='estufa')home.cover='relevo';
  const page=state.pages.find(p=>p.id==='notes');
  if(page){
    if(page.title==='Caderno de campo')page.title='Caderno de notas';
    const notes=demo.pages.find(p=>p.id==='notes').blocks;
    for(const b of page.blocks){
      const i=demoNotes.findIndex(([title,text])=>b.title===title&&b.text===text);
      if(i>=0 && subjects.get(b.subject)===notes[i].subject)Object.assign(b,{title:notes[i].title,text:notes[i].text,subject:notes[i].subject});
    }
  }
  const card=state.cards.find(c=>c.id==='card1'&&c.page==='notes'&&c.text==='Pesquisa de campo');if(card)card.text='Revisão da semana';
  const field=state.fields.find(f=>f.id==='subject');
  if(field) {
    const used=new Set([...state.records.map(r=>r.values.subject),...state.pages.flatMap(p=>p.blocks.map(b=>b.subject))]);
    field.options=[...new Set(field.options.flatMap(name=>subjects.has(name)&&!used.has(name)?[subjects.get(name)]:[name]).concat([...used].filter(Boolean)))];
  }
  state.brandEdition=1;
  return true;
}