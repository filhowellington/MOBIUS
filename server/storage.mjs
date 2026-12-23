import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { updateDemo } from './brand-migration.mjs';
import { workspace } from './seed.mjs';

export const KINDS = 'heading text list check link attachment shortcuts capture today deadlines projects subjects sources table calendar board'.split(' ');
export const GROUPS = ['Tarefa', 'Projeto', 'Matéria', 'Ideia'];
export const STATUSES = ['A fazer', 'Em curso', 'Concluído'];
export const COVERS = ['herbario', 'folhagem', 'relevo', 'orbita', 'nenhuma', 'estufa', 'botanica', 'oficina', 'observatorio'];
export const MAX_FILE = 24 * 1024 ** 2;
export const MAX_BACKUP = 256 * 1024 ** 2;

export class Conflict extends Error {
  status = 409;
}

export function requireValid(condition, message = 'Estrutura de dados inválida.') {
  if (!condition) throw Object.assign(new Error(message), { status: 400 });
}

const isString = value => typeof value === 'string';
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = value => isString(value) && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const hasTitle = value => isString(value) && value.trim().length > 0;

export function validDate(value) {
  if (value === '') return true;
  requireValid(isString(value) && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value), 'Data inválida.');
  const date = new Date(value + 'T00:00:00Z');
  requireValid(Number.isFinite(date.getTime()) && date.getUTCFullYear() > 0 && date.toISOString().slice(0, 10) === value, 'Data inválida.');
  return true;
}

function rowsById(rows) {
  requireValid(Array.isArray(rows));
  const byId = new Map();
  for (const row of rows) {
    requireValid(isObject(row) && isId(row.id) && !byId.has(row.id), 'Identificador ausente, inválido ou repetido.');
    byId.set(row.id, row);
  }
  return byId;
}

import {initRewards,wearable} from './rewards.mjs';
import {validMascot} from '../web/mascot-options.js';
export function validate(state) {
  requireValid(isObject(state) && ['botanico', 'indigo', 'ambar'].includes(state.theme));
  if (state.mascot !== undefined) requireValid(validMascot(state.mascot),'Personalização do Mobi inválida.');
  if (state.focusSession !== undefined) {
    const session = state.focusSession;
    requireValid(isObject(session) && ['work', 'break'].includes(session.mode) &&
      [session.remaining, session.endsAt].every(value => Number.isFinite(value) && value >= 0), 'Sessão de foco inválida.');
  }
  if (state.studyProfile !== undefined) {
    const p=state.studyProfile, within=(n,max)=>Number.isInteger(n) && n>=1 && n<=max;
    requireValid(isObject(p) && ['pomodoro','deep','recall','custom'].includes(p.method) && within(p.work,180) && Number.isInteger(p.pause) && p.pause>=0 && p.pause<=60 && within(p.goal,24) && Number.isInteger(p.pose) && p.pose>=0 && p.pose<6,'Preferências de estudo inválidas.');
  }
  if (state.studyCycle !== undefined) {
    const c=state.studyCycle;
    requireValid(isObject(c) && Object.keys(c).every(key=>['method','work','pause'].includes(key)) && ['pomodoro','deep','recall','custom'].includes(c.method) && Number.isInteger(c.work) && c.work>=1 && c.work<=180 && Number.isInteger(c.pause) && c.pause>=0 && c.pause<=60,'Ciclo de estudo inválido.');
  }
  if (state.studyDays !== undefined) {
    requireValid(isObject(state.studyDays) && Object.entries(state.studyDays).every(([day,d])=>day && validDate(day) && isObject(d) && Number.isSafeInteger(d.sessions) && d.sessions>=0 && typeof d.achieved==='boolean'),'Histórico de estudo inválido.');
  }
  const pages = rowsById(state.pages);
  const records = rowsById(state.records);
  const fields = rowsById(state.fields);
  const cards = rowsById(state.cards);
  const files = rowsById(state.attachments);
  rowsById(state.edges);
  requireValid(pages.get('home')?.parent === null, 'Página inicial ausente ou inválida.');

  const boards = new Set(['free']);
  const owners = new Set([...files.keys(), ...cards.keys()]);
  requireValid(owners.size === files.size + cards.size, 'Identificadores de fontes repetidos.');
  const visited = new Set();
  for (const page of pages.values()) {
    requireValid(hasTitle(page.title) && isString(page.description) && COVERS.includes(page.cover));
    const ancestors = new Set();
    let id = page.id;
    while (id !== null && !visited.has(id)) {
      requireValid(pages.has(id) && !ancestors.has(id), 'Hierarquia circular ou página ausente.');
      ancestors.add(id);
      id = pages.get(id).parent;
    }
    for (const ancestor of ancestors) visited.add(ancestor);
    requireValid(Array.isArray(page.blocks));
    for (const block of page.blocks) {
      requireValid(isObject(block) && isId(block.id) && !owners.has(block.id), 'Identificador de bloco inválido ou repetido.');
      owners.add(block.id);
      requireValid(KINDS.includes(block.kind) && isString(block.title) && ['inteira', 'metade'].includes(block.width));
      if (block.kind === 'board') boards.add(block.id);
      if (block.file) requireValid(files.has(block.file), 'Anexo ausente.');
      for (const key of ['text', 'url', 'group', 'subject', 'status', 'sort', 'period']) {
        if (Object.hasOwn(block, key)) requireValid(isString(block[key]));
      }
    }
  }
  for (const field of fields.values()) {
    requireValid(hasTitle(field.name) && ['text', 'date', 'status', 'select'].includes(field.type));
    requireValid(Array.isArray(field.options) && field.options.every(isString));
  }
  for (const record of records.values()) {
    requireValid(hasTitle(record.title) && GROUPS.includes(record.group) && STATUSES.includes(record.status));
    requireValid(['Normal', 'Alta'].includes(record.priority) && COVERS.includes(record.cover));
    if (record.projectId) requireValid(record.group !== 'Projeto' && records.get(record.projectId)?.group === 'Projeto', 'Projeto superior inválido.');
    if (record.canvas !== undefined) validateCanvas(record.canvas, files, owners);
    validDate(record.date);
    requireValid(isObject(record.values));
    for (const [key, value] of Object.entries(record.values)) {
      const field = fields.get(key);
      requireValid(field && isString(value));
      if (value && field.type === 'date') validDate(value);
      if (value && ['select', 'status'].includes(field.type)) requireValid(field.options.includes(value));
    }
  }
  if(state.knowledgeLayouts!==undefined) {
    requireValid(Array.isArray(state.knowledgeLayouts));
    const scopes=new Set();
    for(const level of state.knowledgeLayouts){
      requireValid(isObject(level)&&(level.title===undefined||isString(level.title))&&isString(level.scope)&&!scopes.has(level.scope));scopes.add(level.scope);
      for(const key of ['blocks','links','cuts','positions','omitted'])requireValid(Array.isArray(level[key]));
      const blocks=rowsById(level.blocks);
      for(const n of blocks.values()){
        requireValid(!owners.has(n.id)&&['text','file'].includes(n.type)&&isString(n.text));owners.add(n.id);
        if(n.type==='file')requireValid(files.has(n.file),'Arquivo vinculado ao mapa ausente.');
      }
      for(const n of [...level.positions,...level.blocks])requireValid(isObject(n)&&isString(n.id)&&[n.x,n.y].every(v=>Number.isInteger(v)&&Math.abs(v)<=250000));
      for(const e of [...level.links,...level.cuts])requireValid(isObject(e)&&isString(e.a)&&isString(e.b)&&e.a!==e.b);
      requireValid(level.omitted.every(isString)&&!level.omitted.includes('hub'));
    }
  }
  for (const card of cards.values()) {
    requireValid(boards.has(card.board) && isString(card.text));
    requireValid((card.page === null || pages.has(card.page)) && (card.record === null || records.has(card.record)));
    requireValid([card.x, card.y].every(n => Number.isInteger(n) && n >= 0 && n <= 4000));
  }
  for (const edge of state.edges) {
    requireValid(cards.has(edge.a) && cards.has(edge.b) && edge.a !== edge.b && cards.get(edge.a).board === cards.get(edge.b).board);
  }
  for (const file of files.values()) {
    requireValid(isString(file.name) && ['Pronto', 'Requer OCR', 'Erro', 'Parcial · requer OCR', 'Sem texto'].includes(file.status));
    requireValid(Array.isArray(file.chunks) && file.chunks.every(c => isObject(c) && isString(c.text) && isString(c.loc)));
  }
  return true;
}

function validateCanvas(canvas, files, owners) {
  requireValid(isObject(canvas) && Array.isArray(canvas.edges), 'Estúdio inválido.');
  const nodes = rowsById(canvas.nodes);
  requireValid(canvas.nodes.filter(n => n.type === 'root').length === 1, 'Atividade central ausente ou repetida.');
  for (const node of nodes.values()) {
    requireValid(!owners.has(node.id), 'Identificador de bloco de estúdio repetido.');
    owners.add(node.id);
    requireValid(['root','text','plan','file'].includes(node.type) && isString(node.text));
    requireValid([node.x,node.y].every(n => Number.isInteger(n) && Math.abs(n) <= 250000), 'Posição de bloco inválida.');
    if (node.type === 'file') requireValid(files.has(node.file), 'Arquivo vinculado ausente.');
  }
  const pairs = new Set();
  for (const edge of canvas.edges) {
    requireValid(isObject(edge) && nodes.has(edge.a) && nodes.has(edge.b) && edge.a !== edge.b, 'Conexão inválida.');
    const pair = [edge.a,edge.b].sort().join('/');
    requireValid(!pairs.has(pair), 'Conexão repetida.');
    pairs.add(pair);
  }
}

export function chunks(text, location) {
  const clean = text.trim().replace(/\s+/gu, ' ');
  const chars = Array.from(clean);
  const parts = [];
  for (let start = 0; start < chars.length; start += 780) {
    parts.push({
      text: chars.slice(start, start + 880).join(''),
      loc: chars.length <= 880 ? location : location + ' · caractere ' + (start + 1),
    });
  }
  return parts;
}

function documents(state) {
  const result = new Map();
  const recordTitles = new Map(state.records.map(r => [r.id, r.title]));
  for (const page of state.pages) {
    for (const block of page.blocks) {
      if (['heading', 'text', 'check', 'list', 'link'].includes(block.kind)) {
        result.set(block.id, { owner: block, title: block.title || page.title, parts: chunks(block.text || block.title, page.title) });
      }
    }
  }
  for (const card of state.cards) {
    const title = card.record ? recordTitles.get(card.record) : card.text;
    result.set(card.id, { owner: card, title, parts: chunks(title + ' ' + card.text, 'Cartão do quadro') });
  }
  for (const record of state.records) {
    for (const node of record.canvas?.nodes || []) {
      if (node.type === 'text' && node.text.trim()) result.set(node.id, {
        owner: node, title: record.title, parts: chunks(node.text, 'Estúdio · ' + record.title)
      });
    }
  }
  for (const level of state.knowledgeLayouts||[]) {
    for (const node of level.blocks) if(node.type==='text'&&node.text.trim()){
      const title=level.title||'Segundo Cérebro';
      result.set(node.id,{owner:node,title,parts:chunks(node.text,title)});
    }
  }
  for (const file of state.attachments) {
    result.set(file.id, { owner: file, title: file.name, parts: file.chunks });
  }
  return result;
}

function sameDocument(a, b) {
  return b && a.title === b.title && a.parts.length === b.parts.length &&
    a.parts.every((part, index) => part.loc === b.parts[index].loc && part.text === b.parts[index].text);
}

function updateIndex(db, state, previousState) {
  const previous = previousState ? documents(previousState) : new Map();
  const current = documents(state);
  const remove = db.prepare('DELETE FROM sources WHERE owner=?');
  const insert = db.prepare('INSERT INTO sources(owner,part,title,loc,body) VALUES(?,?,?,?,?)');
  const updated = Date.now();
  if (!previousState) db.exec('DELETE FROM sources');
  for (const id of previous.keys()) {
    if (!current.has(id)) remove.run(id);
  }
  for (const [id, doc] of current) {
    if (sameDocument(doc, previous.get(id))) continue;
    if (previousState) {
      if (previous.has(id)) remove.run(id);
      doc.owner.updated = updated;
    }
    for (const [index, part] of doc.parts.entries()) {
      insert.run(id, String(index), doc.title, part.loc, part.text);
    }
  }
}

const stopwords = new Set('a o os as e com sem da de do das dos em um uma que é são como para por quais qual onde sobre se me no na nos nas'.split(' '));

export class Store {
  #transactionActive = false;

  constructor(path, blank = false, today) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    try {
      this.db.exec('PRAGMA busy_timeout=12000');
      this.transaction(() => {
        this.db.exec("CREATE TABLE IF NOT EXISTS workspace(rev INTEGER, body TEXT);" +
          "CREATE TABLE IF NOT EXISTS tutorial_progress(id INTEGER PRIMARY KEY CHECK(id=1), chapter TEXT NOT NULL, status TEXT NOT NULL);" +
          "CREATE TABLE IF NOT EXISTS tutorial_path(id INTEGER PRIMARY KEY CHECK(id=1), trail TEXT NOT NULL);" +
          "CREATE TABLE IF NOT EXISTS tutorial_success(chapter TEXT PRIMARY KEY);" +
          "CREATE TABLE IF NOT EXISTS tutorial_practice(id INTEGER PRIMARY KEY CHECK(id=1), chapter TEXT NOT NULL);" +
          "CREATE TABLE IF NOT EXISTS originals(id TEXT PRIMARY KEY, data BLOB);" +
          "CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY, rev INTEGER, body TEXT, status TEXT);" +
          "CREATE VIRTUAL TABLE IF NOT EXISTS sources USING fts5(owner UNINDEXED, part UNINDEXED, title, loc, body, tokenize='unicode61 remove_diacritics 2')");
        const exists=this.db.prepare('SELECT 1 FROM workspace').get();
        initRewards(this.db,exists?this.read().state:{records:[]});
        if (!exists) {
          const state = workspace(blank, today);
          validate(state);
          this.db.prepare('INSERT INTO workspace VALUES(1,?)').run(JSON.stringify(state));
          updateIndex(this.db, state, null);
        } else {
          const current=this.read();
          if(updateDemo(current.state))this.save(current.rev,current.state,true);
        }
      });
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  transaction(operation, write = true) {
    this.db.exec(write ? 'BEGIN IMMEDIATE' : 'BEGIN');
    this.#transactionActive = true;
    try {
      const result = operation(this.db);
      if (typeof result?.then === 'function') throw new Error('A transação deve ser síncrona.');
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    } finally {
      this.#transactionActive = false;
    }
  }

  read() {
    const { rev, body } = this.db.prepare('SELECT rev,body FROM workspace').get();
    return { rev, state: JSON.parse(body) };
  }

  save(rev, state, rebuild = false) {
    if (!this.#transactionActive) return this.transaction(() => this.save(rev, state, rebuild));
    const old = this.read();
    if (old.rev !== rev) throw new Conflict('Outra janela alterou o espaço. Reabra a edição para continuar.');
    validate(state);
    if(state.mascot?.animal==='robot'){
      const allowed=wearable(this.db,state.mascot);
      if(rebuild)state.mascot=allowed;
      else requireValid(Object.keys(allowed).every(k=>allowed[k]===state.mascot[k]),'Adquira o item na lojinha do Mobi.');
    }
    if (rebuild && updateDemo(state)) validate(state);
    const retained = new Set(state.attachments.map(a => a.id));
    const available = new Set(this.db.prepare('SELECT id FROM originals').all().map(r => r.id));
    for (const id of retained) requireValid(available.has(id), 'Falta o original de um anexo.');
    const remove = this.db.prepare('DELETE FROM originals WHERE id=?');
    for (const id of available) {
      if (!retained.has(id)) remove.run(id);
    }
    updateIndex(this.db, state, rebuild ? null : old.state);
    const body = JSON.stringify(state);
    requireValid(Buffer.byteLength(body) <= MAX_BACKUP, 'A estrutura textual do espaço excede 256 MiB.');
    this.db.prepare('UPDATE workspace SET rev=?,body=?').run(rev + 1, body);
    return { rev: rev + 1, state };
  }

  search(question) {
    requireValid(isString(question), 'Digite uma consulta.');
    const words = question.toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu) || [];
    const query = words.slice(0, 40).filter(w => !stopwords.has(w)).map(w => '"' + w + '"*').join(' OR ');
    if (!query) return [];
    return this.db.prepare('SELECT owner,CAST(part AS INTEGER) AS part,title,loc,body AS text FROM sources WHERE sources MATCH ? ORDER BY rank LIMIT 12').all(query);
  }

  close() {
    this.db.close();
  }
}
