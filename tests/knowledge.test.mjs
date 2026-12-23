import assert from 'node:assert/strict';
import test from 'node:test';
import {Store} from '../server/storage.mjs';
import {updateDemo} from '../server/brand-migration.mjs';
import {knowledgeMap} from '../web/knowledge.js';
import {workspace} from '../server/seed.mjs';

test('a atualização reconhece a demonstração e preserva títulos e assuntos personalizados',()=>{
  const s=workspace();delete s.brandEdition;
  const project=s.records.find(r=>r.id==='p1');
  project.title='Atlas botânico';project.values.subject='Botânica';
  const edited=s.records.find(r=>r.id==='p3');
  edited.title='Meu projeto';edited.values.subject='Matemática';
  s.fields[0].options=['Botânica','Design','Matemática'];
  assert.equal(updateDemo(s),true);
  assert.equal(project.title,'Planejamento semanal');
  assert.equal(project.values.subject,'Pessoal');
  assert.equal(edited.title,'Meu projeto');
  assert.ok(s.fields[0].options.includes('Matemática'));
  assert.equal(updateDemo(s),false);
});

test('mapa salvo indexa notas e mantém as edições quando aparecem novos assuntos',()=>{
  const db=new Store(':memory:');
  try {
    const {state,rev}=db.read();
    const map=knowledgeMap(state);
    map.graph.nodes.push({id:'memo',type:'text',text:'Confirmar disponibilidade',x:-12,y:28});
    map.graph.edges.push({a:'hub',b:'memo'});
    const hidden=map.graph.nodes.find(n=>n.type==='reference');
    map.graph.nodes=map.graph.nodes.filter(n=>n!==hidden);
    map.graph.edges=map.graph.edges.filter(e=>e.a!==hidden.id&&e.b!==hidden.id);
    state.knowledgeLayouts=[map.layout()];
    const result=db.save(rev,state);
    assert.equal(db.search('disponibilidade')[0].owner,'memo');
    const next=knowledgeMap(result.state);
    assert.equal(next.graph.nodes.some(n=>n.id===hidden.id),false);
    assert.deepEqual(next.graph.nodes.find(n=>n.id==='memo').x,-12);
    next.restoreReferences();
    assert.ok(next.graph.nodes.some(n=>n.id===hidden.id));
    result.state.records[0].values.subject='Novo assunto';
    delete result.state.records[0].projectId;
    assert.ok(knowledgeMap(result.state).refs.has('a:Novo assunto'));
  } finally {db.close();}
});
