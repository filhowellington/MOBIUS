import assert from 'node:assert/strict';
import test from 'node:test';
import {matchCommand} from '../web/commands.js';
import {inRange,rangeName} from '../web/range.js';

test('comandos aceitam iniciais, acentos e priorizam texto contínuo',()=>{
  assert.deepEqual(matchCommand('Página','pagina').indices,[0,1,2,3,4,5]);
  assert.ok(matchCommand('Segundo Cérebro','sgcb'));
  assert.ok(matchCommand('Atividades','ati').score<matchCommand('Assistente de IA','ati').score);
  assert.equal(matchCommand('Projetos','xyz'),null);
});
test('intervalo inclui as duas pontas, exclui sem prazo e respeita virada de ano',()=>{
  const range={from:'2026-12-31',to:'2027-01-02'};
  assert.deepEqual(['','2026-12-30',range.from,'2027-01-01',range.to,'2027-01-03'].map(d=>inRange(d,range)),[false,false,true,true,true,false]);
  assert.equal(inRange('',null),true);
  assert.equal(rangeName({...range,to:range.from}),'31/12/26');
});
