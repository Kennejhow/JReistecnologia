import test from 'node:test';
import assert from 'node:assert/strict';
import {startCustom,advanceCustom} from '../assets/js/custom-flow.mjs';
const run=(...choices)=>choices.reduce(advanceCustom,startCustom());
test('complete integrated journey, including pending payment',()=>{
  const confirmed=run('slot10','confirm');
  assert.equal(confirmed.board.calendar.label,'Agendado');
  const pending=advanceCustom(advanceCustom(confirmed,'pix'),'unpaid');
  assert.equal(pending.board.payment.label,'Aguardando');
  const paid=advanceCustom(pending,'paid');assert.equal(paid.board.payment.label,'Confirmado');
  const end=run('slot15','confirm','pix','paid','complete','yes','positive');
  assert.equal(end.phase,'done');assert.equal(end.board.followup.label,'Concluído');
});
test('booking can be revised, and cancelled before payment',()=>{
  assert.equal(run('slot10','change').phase,'choose');
  const end=run('slot15','confirm','cancel');
  assert.equal(end.phase,'cancelled');assert.equal(end.board.payment.label,'Não gerado');
});
test('cannot advance without valid action and opt-out stops follow-up',()=>{
  const initial=startCustom();assert.equal(advanceCustom(initial,'paid'),initial);
  const end=run('slot10','confirm','pix','paid','complete','no');
  assert.equal(end.board.followup.label,'Não enviado');assert.equal(end.options.length,0);
});
test('negative feedback routes to human in example',()=>{
  assert.match(run('slot10','confirm','pix','paid','complete','yes','negative').board.followup.detail,/equipe/);
});
