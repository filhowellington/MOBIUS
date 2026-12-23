import { randomUUID } from 'node:crypto';

export function uid() {
  return randomUUID().replaceAll('-', '');
}

export function block(kind, title = '', width = 'inteira', options = {}) {
  return { id: uid(), kind, title, width, ...options };
}

export function page(id, title, cover, description, blocks, parent = null) {
  return { id, title, cover, description, parent, blocks };
}

function dateOffset(day, offset) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function localDay(date) {
  if (typeof date === 'string') return date;
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function workspace(blank = false, today = new Date()) {
  const home = page('home', 'Central pessoal', 'relevo', 'Seu ponto de partida para organizar o dia.', []);
  const state = {
    brandEdition: 1,
    theme: 'botanico',
    pages: [home],
    records: [],
    fields: [
      { id: 'subject', name: 'Matéria', type: 'select', options: ['Pessoal', 'Trabalho', 'Estudos'] },
      { id: 'progress', name: 'Progresso (%)', type: 'text', options: [] },
    ],
    cards: [],
    edges: [],
    attachments: [],
  };
  if (blank) return state;
  home.blocks.push(
    block('capture', 'Captura rápida'),
    block('today', 'Meu dia', 'metade'),
    block('deadlines', 'Próximos prazos', 'metade'),
    block('projects', 'Projetos em curso', 'inteira', { status: 'Em curso' }),
    block('sources', 'Fontes recentes'),
  );
  state.pages.push(
    page('studies', 'Central de estudos', 'botanica', 'Matérias, atividades e notas de estudo.', [
      block('subjects', 'Minhas matérias'),
      block('table', 'Atividades e provas', 'inteira', { group: 'Tarefa' }),
      block('calendar', 'Calendário'),
      block('sources', 'Notas vinculadas'),
    ]),
    page('weekly', 'Planejador semanal', 'orbita', 'Uma semana de cada vez.', [
      block('calendar', 'Agenda semanal', 'metade', { period: 'week' }),
      block('deadlines', 'Próximos prazos', 'metade'),
      block('today', 'Prioridades', 'inteira', { priority: 'Alta' }),
      block('shortcuts', 'Atalhos'),
    ]),
    page('notes', 'Caderno de notas', 'folhagem', 'Observações e referências.', [
      block('text', 'Prioridades da semana', 'inteira', {
        subject: 'Pessoal',
        text: 'Escolher três prioridades e reservar um horário para revisar o que ficou pendente.',
      }),
      block('text', 'Pauta de revisão', 'inteira', {
        subject: 'Trabalho',
        text: 'Reunir as decisões, os materiais de apoio e os próximos passos antes da reunião.',
      }),
    ], 'studies'),
  );
  function record(id, title, { group = 'Tarefa', offset, status = 'A fazer', subject = '', progress = '', cover = 'folhagem', priority = 'Normal' } = {}) {
    const date = offset === undefined ? '' : dateOffset(localDay(today), offset);
    state.records.push({ id, title, group, date, status, priority, values: { subject, progress }, cover });
  }
  record('t1', 'Revisar as prioridades da semana', { offset: 0, subject: 'Pessoal', priority: 'Alta' });
  record('t2', 'Preparar a pauta da reunião', { offset: 0, subject: 'Trabalho', status: 'Em curso' });
  record('t3', 'Organizar referências da semana', { offset: 0, status: 'Concluído' });
  record('t4', 'Consolidar o plano da semana', { offset: 2, subject: 'Pessoal' });
  record('t5', 'Apresentar a proposta', { offset: 4, subject: 'Trabalho', cover: 'relevo' });
  record('t6', 'Concluir a revisão do módulo', { offset: 6, subject: 'Estudos', cover: 'orbita' });
  for (const [id, title, subject, progress, cover] of [
    ['p1', 'Planejamento semanal', 'Pessoal', '65', 'botanica'],
    ['p2', 'Revisão de propostas', 'Trabalho', '40', 'oficina'],
    ['p3', 'Trilha de estudos', 'Estudos', '25', 'observatorio'],
  ]) {
    record(id, title, { group: 'Projeto', status: 'Em curso', subject, progress, cover });
    record('s' + id, subject, { group: 'Matéria', subject, cover });
  }
  for (const [task,project] of [['t1','p1'],['t2','p2'],['t4','p1'],['t5','p2'],['t6','p3']]) state.records.find(r=>r.id===task).projectId=project;
  state.cards.push(
    { id: 'card1', board: 'free', text: 'Revisão da semana', page: 'notes', record: null, x: 36, y: 48 },
    { id: 'card2', board: 'free', text: '', page: null, record: 't1', x: 360, y: 165 },
  );
  state.edges.push({ id: 'edge1', a: 'card1', b: 'card2' });
  return state;
}
