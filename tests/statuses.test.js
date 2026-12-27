import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES,
  PAYMENT_STATUSES,
  TRANSITIONS,
  stageIndex,
  isOfferComplete,
  getStageView,
} from '../src/statuses.js';

test('STAGES: 5 этапов в нужном порядке, без статусов оплаты', () => {
  assert.deepEqual(
    STAGES.map((s) => s.id),
    ['received', 'matching', 'offer_ready', 'in_progress', 'completed'],
  );
  assert.deepEqual(
    STAGES.map((s) => s.label),
    [
      'Заявка получена',
      'Подбираем товары',
      'Предложение готово',
      'Заявка в работе',
      'Заявка завершена',
    ],
  );
  for (const stage of STAGES) {
    assert.ok(stage.description.length > 0);
  }
  const ids = STAGES.map((s) => s.id);
  assert.ok(!ids.includes('unpaid'));
  assert.ok(!ids.includes('awaiting_payment'));
  assert.ok(!ids.includes('paid'));
});

test('PAYMENT_STATUSES: 3 статуса оплаты', () => {
  assert.deepEqual(
    PAYMENT_STATUSES.map((s) => s.id),
    ['unpaid', 'awaiting_payment', 'paid'],
  );
  assert.deepEqual(
    PAYMENT_STATUSES.map((s) => s.label),
    ['Не оплачено', 'Ожидает оплаты', 'Оплачено'],
  );
});

test('TRANSITIONS: 4 перехода между соседними этапами', () => {
  assert.equal(TRANSITIONS.length, 4);
  TRANSITIONS.forEach((t, i) => {
    assert.equal(t.from, STAGES[i].id);
    assert.equal(t.to, STAGES[i + 1].id);
    assert.ok(t.label.length > 0);
  });
});

test('stageIndex находит этап и возвращает -1 для неизвестного', () => {
  assert.equal(stageIndex('matching'), 1);
  assert.equal(stageIndex('xxx'), -1);
});

test('isOfferComplete', () => {
  assert.equal(isOfferComplete(9, 10), false);
  assert.equal(isOfferComplete(10, 10), true);
  assert.equal(isOfferComplete(0, 0), false);
});

test('getStageView: matching + unpaid', () => {
  const view = getStageView('matching', 'unpaid');
  assert.equal(view.currentIndex, 1);
  assert.equal(view.steps.length, 5);
  assert.equal(view.steps[0].state, 'done');
  assert.equal(view.steps[1].state, 'current');
  assert.equal(view.steps[2].state, 'todo');
  assert.equal(view.steps[3].state, 'todo');
  assert.equal(view.steps[4].state, 'todo');
  assert.equal(view.actionRequired, false);
  assert.equal(view.actionCta, null);
  assert.equal(view.payment.label, 'Не оплачено');
});

test('getStageView: offer_ready + awaiting_payment требует действия', () => {
  const view = getStageView('offer_ready', 'awaiting_payment');
  assert.equal(view.currentIndex, 2);
  assert.equal(view.actionRequired, true);
  assert.deepEqual(view.actionCta, { label: 'Перейти к счёту', target: '#payment-card' });
  assert.equal(view.payment.label, 'Ожидает оплаты');
});

test('getStageView: in_progress + paid', () => {
  const view = getStageView('in_progress', 'paid');
  assert.equal(view.currentIndex, 3);
  assert.equal(view.actionRequired, false);
  assert.equal(view.payment.label, 'Оплачено');
});

test('getStageView: completed + paid', () => {
  const view = getStageView('completed', 'paid');
  assert.equal(view.currentIndex, 4);
  assert.equal(view.steps[0].state, 'done');
  assert.equal(view.steps[1].state, 'done');
  assert.equal(view.steps[2].state, 'done');
  assert.equal(view.steps[3].state, 'done');
  assert.equal(view.steps[4].state, 'done');
  assert.equal(view.actionRequired, false);
});

test('getStageView: неизвестные значения дают первый этап и unpaid', () => {
  const view = getStageView('xxx', 'yyy');
  assert.equal(view.currentIndex, 0);
  assert.equal(view.steps[0].id, 'received');
  assert.equal(view.payment.id, 'unpaid');
});

test('getStageView не мутирует исходные массивы', () => {
  const stagesBefore = JSON.stringify(STAGES);
  const paymentsBefore = JSON.stringify(PAYMENT_STATUSES);
  const transitionsBefore = JSON.stringify(TRANSITIONS);

  getStageView('offer_ready', 'awaiting_payment');
  getStageView('xxx', 'yyy');

  assert.equal(JSON.stringify(STAGES), stagesBefore);
  assert.equal(JSON.stringify(PAYMENT_STATUSES), paymentsBefore);
  assert.equal(JSON.stringify(TRANSITIONS), transitionsBefore);
  assert.ok(STAGES.every((s) => !('state' in s)));
});
