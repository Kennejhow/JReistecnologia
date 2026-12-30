import test from 'node:test';
import assert from 'node:assert/strict';
import {startEssential,advanceEssential} from '../assets/js/essential-flow.mjs';
const run=(...inputs)=>inputs.reduce(advanceEssential,startEssential());
test('numbered booking flow reproduces the requested example',()=>{
  assert.equal(run('1').step,'service');
  assert.equal(run('1','3').step,'time');
  assert.equal(run('1','3','3').step,'other');
  const done=run('1','3','3','sábado às 14h');
  assert.equal(done.step,'done');assert.match(done.reply,/equipe.*disponibilidade/);
  assert.equal(run('1','2','1').step,'done');
  assert.match(run('1','2','2').reply,/Barba.*19h/);
});
test('checking and canceling are illustrative, and cancel needs confirmation',()=>{
  assert.match(run('2').reply,/Agendamento de exemplo/);
  assert.equal(run('2','1').step,'menu');
  assert.equal(run('3').step,'cancel');assert.match(run('3','1').reply,/Nenhuma agenda real/);
  assert.match(run('3','2').reply,/mantido/);
});
test('invalid input never changes plan or bypasses choices',()=>{
  assert.equal(run('agendar').step,'menu');
  assert.equal(run('1','9').step,'service');
  assert.equal(run('1','1','3','').step,'other');
  assert.equal(run('1','1','3','x'.repeat(81)).step,'other');
});
