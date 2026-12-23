export const methods = {
  pomodoro: {name:'Pomodoro',work:25,pause:5,tip:'Escolha uma tarefa pequena. Trabalhe nela até o fim deste ciclo.'},
  deep: {name:'Foco profundo',work:50,pause:10,tip:'Reserve este bloco para um único projeto. Guarde as outras ideias para a pausa.'},
  recall: {name:'Revisão ativa',work:15,pause:5,tip:'Feche as notas. Explique o assunto de memória e confira o que faltou ao final.'},
  custom: {name:'Meu ritmo',work:30,pause:7,tip:'Escolha o que pretende concluir antes da próxima pausa.'}
};
export const defaultProfile = {method:'pomodoro',work:25,pause:5,goal:3,pose:0};
export function profile(state) { return {...defaultProfile,...state.studyProfile,...state.studyCycle}; }
export function suggestedPause(minutes) {
  return Math.max(1, Math.min(30, Math.round(minutes / 5)));
}
export function applyStudyPlan(state, plan, remember) {
  finishSession(state);
  const previous=profile(state);
  const {method,work,pause,goal,pose}=plan;
  const saved=state.studyProfile || defaultProfile;
  state.studyProfile=remember ? {...plan} : {...saved,goal,pose};
  if(remember || (saved.method===method && saved.work===work && saved.pause===pause)) delete state.studyCycle;
  else state.studyCycle={method,work,pause};
  const session=state.focusSession;
  const mode=session?.mode==='break' && pause ? 'break' : 'work';
  if (!session || mode!==session.mode || (mode==='work' ? previous.work!==work : previous.pause!==pause)) {
    state.focusSession={mode,remaining:sessionSeconds(state,mode),endsAt:0};
  }
}
export function nextFocus(state, start, now=Date.now()) {
  finishSession(state,now);
  delete state.studyCycle;
  const remaining=sessionSeconds(state,'work');
  state.focusSession={mode:'work',remaining,endsAt:start?now+remaining*1000:0};
}
export function sessionSeconds(state,mode) {const p=profile(state);return 60*(mode==='break'?p.pause:p.work);}
export function finishSession(state, now=Date.now()) {
  const session = state.focusSession;
  if (!session?.endsAt || session.endsAt>now) return false;
  if (session.mode==='work') {
    const date = new Date(session.endsAt);
    const day = [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    state.studyDays ||= {};
    const entry = state.studyDays[day] ||= {sessions:0,achieved:false};
    entry.sessions++;
    if (entry.sessions >= profile(state).goal) entry.achieved=true;
  }
  session.endsAt=0;
  session.remaining=0;
  return true;
}
