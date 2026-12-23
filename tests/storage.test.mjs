import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store, Conflict, validate } from '../server/storage.mjs';
import { workspace } from '../server/seed.mjs';

test('estúdio aceita posições livres e rejeita vínculos quebrados sem alterar o índice', () => {
  const store = new Store(':memory:');
  try {
    const snapshot = store.read();
    const record = snapshot.state.records.find(r => r.id === 't1');
    record.projectId = 'p1';
    record.canvas = {
      nodes: [
        {id:'centro', type:'root', x:-680, y:20, text:''},
        {id:'nota', type:'text', x:120, y:-85, text:'Fitocromos no herbário'}
      ],
      edges: [{a:'centro', b:'nota'}]
    };
    const saved = store.save(snapshot.rev, snapshot.state);
    assert.equal(store.search('fitocromos')[0].owner, 'nota');
    const invalid = structuredClone(saved.state);
    invalid.records.find(r => r.id === 't1').canvas.nodes.pop();
    assert.throws(() => store.save(saved.rev, invalid));
    assert.equal(store.read().rev, saved.rev);
    assert.equal(store.search('fitocromos')[0].owner, 'nota');
  } finally { store.close(); }
});

test('duas janelas editam a mesma tarefa, cartão e índice após reiniciar', t => {
  const dir = mkdtempSync(join(tmpdir(), 'mobius-store-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'workspace.sqlite3');
  const first = new Store(path, false, '2028-02-29');
  const second = new Store(path);
  try {
    const snapshot = first.read();
    const stale = second.read();
    const task = snapshot.state.records.find(r => r.id === 't1');
    const card = snapshot.state.cards.find(c => c.record === task.id);
    task.title = 'Examinar esporófito';
    task.date = '2028-03-02';
    const note = snapshot.state.pages.find(p => p.id === 'notes').blocks[0];
    note.text = 'Coleta de cloroplastos para ensaio.';
    first.save(snapshot.rev, snapshot.state);
    assert.throws(() => second.save(stale.rev, stale.state), Conflict);
    assert.equal(second.search('esporofito')[0].owner, card.id);
    assert.equal(second.search('cloroplastos')[0].owner, note.id);
    assert.deepEqual(second.search('esporos'), []);
    assert.deepEqual(second.search('da de para'), []);
  } finally {
    first.close();
    second.close();
  }
  const reopened = new Store(path);
  try {
    const snapshot = reopened.read();
    const task = snapshot.state.records.find(r => r.id === 't1');
    const card = snapshot.state.cards.find(c => c.record === task.id);
    assert.equal(snapshot.rev, 2);
    assert.equal(task.date, '2028-03-02');
    assert.equal(reopened.search('esporofito')[0].owner, card.id);
    assert.deepEqual([card.x, card.y], [360, 165]);
    assert.ok(snapshot.state.edges.some(e => e.b === card.id));
  } finally {
    reopened.close();
  }
});

test('originais, metadados e índice avançam e revertem juntos', t => {
  const store = new Store(':memory:', true);
  t.after(() => store.close());
  const { rev, state } = store.read();
  const attachment = { id: 'fonte1', name: 'dados.txt', status: 'Pronto', chunks: [{ text: 'Fósseis da serra', loc: 'Linha 2' }] };
  state.attachments.push(attachment);
  assert.throws(() => store.save(rev, state), /original/);
  store.transaction(db => {
    db.prepare('INSERT INTO originals VALUES(?,?)').run(attachment.id, Buffer.from('Fósseis da serra'));
    store.save(rev, state);
  });
  assert.equal(store.search('fosseis')[0].loc, 'Linha 2');
  const current = store.read();
  current.state.attachments = [];
  assert.throws(() => store.transaction(() => {
    store.save(current.rev, current.state);
    throw new Error('Teste de reversão');
  }), /reversão/);
  assert.equal(store.read().rev, current.rev);
  assert.equal(store.search('fosseis')[0].owner, attachment.id);
  assert.ok(store.db.prepare('SELECT data FROM originals WHERE id=?').get(attachment.id));
  store.save(current.rev, current.state);
  assert.deepEqual(store.search('fosseis'), []);
  assert.equal(store.db.prepare('SELECT data FROM originals WHERE id=?').get(attachment.id), undefined);
});

test('exemplos, galeria, datas, hierarquia e vínculos aceitos pelo editor', () => {
  const state = workspace(false, '2028-02-29');
  assert.ok(validate(state));
  assert.equal(state.records.find(r => r.id === 't4').date, '2028-03-02');
  state.pages[0].cover = 'herbario';
  state.focusSession = { mode: 'work', remaining: 1500, endsAt: 0 };
  assert.ok(validate(state));
  state.pages.find(p => p.id === 'studies').parent = 'notes';
  assert.throws(() => validate(state), /circular/);
  state.pages.find(p => p.id === 'studies').parent = null;
  state.records[0].date = '2027-02-29';
  assert.throws(() => validate(state), /Data inválida/);
  state.records[0].date = '';
  state.cards[0].record = 'ausente';
  assert.throws(() => validate(state));
  assert.deepEqual(workspace(true).pages[0].blocks, []);
});
