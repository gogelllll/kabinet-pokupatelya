import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_STATE_IDS,
  parseStateId,
  getDefaultStateId,
  getStateDef,
  listStates,
} from '../src/state.js';

const demoStates = JSON.parse(
  readFileSync(new URL('../data/demo-states.json', import.meta.url), 'utf8'),
);

test('DEFAULT_STATE_IDS: 4 допустимых id по умолчанию', () => {
  assert.deepEqual(DEFAULT_STATE_IDS, ['matching', 'offer_ready', 'in_progress', 'completed']);
});

test('parseStateId: примеры из задания', () => {
  assert.equal(parseStateId('?state=offer_ready'), 'offer_ready');
  assert.equal(parseStateId('state=offer_ready'), 'offer_ready');
  assert.equal(parseStateId('?foo=1&state=in_progress'), 'in_progress');
  assert.equal(parseStateId('?state=xxx'), null);
  assert.equal(parseStateId(''), null);
  assert.equal(parseStateId('?foo=1'), null);
  assert.equal(parseStateId('?state='), null);
  assert.equal(parseStateId('?state=completed&x=1'), 'completed');
  assert.equal(parseStateId(null), null);
  assert.equal(parseStateId(undefined), null);
});

test('parseStateId: кастомный validIds и отсутствие мутации', () => {
  const customValid = ['foo'];
  assert.equal(parseStateId('?state=foo', ['foo']), 'foo');
  assert.equal(parseStateId('?state=foo', customValid), 'foo');
  assert.deepEqual(customValid, ['foo']);
});

test('getDefaultStateId: defaultState и запасные варианты', () => {
  assert.equal(getDefaultStateId(demoStates), 'matching');
  assert.equal(
    getDefaultStateId({ defaultState: 'xxx', states: demoStates.states }),
    'matching',
  );
  assert.equal(getDefaultStateId({}), 'matching');
  assert.equal(getDefaultStateId({ states: [] }), 'matching');
  assert.equal(
    getDefaultStateId({ states: [{ id: 'completed' }, { id: 'offer_ready' }] }),
    'completed',
  );
});

test('getStateDef: найденное состояние, запасное и пустой список', () => {
  assert.equal(getStateDef(demoStates, 'offer_ready').label, 'Предложение готово');
  assert.equal(getStateDef(demoStates, 'xxx').id, 'matching');
  assert.equal(getStateDef(demoStates, '').id, 'matching');
  assert.equal(getStateDef(demoStates, 'offer_ready'), demoStates.states[1]);
  assert.equal(getStateDef({}, 'offer_ready'), null);
  assert.equal(getStateDef({ states: [] }, 'offer_ready'), null);
});

test('listStates: порядок, поля без overrides, исходник не изменён', () => {
  const before = JSON.stringify(demoStates);
  const list = listStates(demoStates);

  assert.equal(list.length, 4);
  assert.deepEqual(
    list.map((s) => s.id),
    ['matching', 'offer_ready', 'in_progress', 'completed'],
  );
  for (const item of list) {
    assert.equal(typeof item.id, 'string');
    assert.ok(item.label.length > 0);
    assert.ok(item.description.length > 0);
    assert.ok(!('overrides' in item));
  }
  assert.deepEqual(listStates({}), []);
  assert.equal(JSON.stringify(demoStates), before);
});
