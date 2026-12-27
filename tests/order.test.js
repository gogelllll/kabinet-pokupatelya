import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  computeSummary,
  applyOverrides,
  validateLine,
  buildInvoiceB64Path,
  buildInvoiceDownloadName,
} from '../src/order.js';

const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'));

const order = readJson(new URL('../data/order.json', import.meta.url));
const demoStates = readJson(new URL('../data/demo-states.json', import.meta.url));

const stateById = (id) => {
  const state = demoStates.states.find((s) => s.id === id);
  assert.ok(state, `Состояние ${id} должно быть в demo-states.json`);
  return state;
};

test('computeSummary: базовая заявка', () => {
  assert.deepEqual(computeSummary(order), {
    matchedCount: 9,
    pendingCount: 1,
    totalCount: 10,
    totalKopecks: 13178600,
    hasPending: true,
    totalIsFinal: false,
  });
});

test('validateLine: все исходные позиции корректны, испорченная копия не проходит', () => {
  for (const item of order.items) {
    assert.equal(validateLine(item), true, `Позиция ${item.id} должна проходить проверку`);
  }

  const matched = order.items.find((item) => item.status === 'matched');
  const broken = { ...matched, lineTotalKopecks: matched.lineTotalKopecks + 1 };
  assert.equal(validateLine(broken), false);

  const pending = order.items.find((item) => item.status === 'pending');
  assert.equal(pending.id, 10);
  assert.equal(validateLine(pending), true);
});

test('applyOverrides: состояние matching совпадает с исходной заявкой и не мутирует её', () => {
  const snapshot = structuredClone(order);
  const result = applyOverrides(order, stateById('matching'));

  assert.deepEqual(result, order);
  assert.deepEqual(order, snapshot);
  assert.notEqual(result, order);
});

test('applyOverrides: состояние offer_ready обновляет позицию 10 и итоги', () => {
  const snapshot = structuredClone(order);
  const result = applyOverrides(order, stateById('offer_ready'));

  assert.equal(result.paymentStatus, 'awaiting_payment');
  assert.equal(result.processedCount, 10);
  assert.equal(result.totalCount, 10);
  assert.equal(result.totalKopecks, 13774600);

  const summary = computeSummary(result);
  assert.equal(summary.matchedCount, 10);
  assert.equal(summary.pendingCount, 0);
  assert.equal(summary.totalKopecks, 13774600);
  assert.equal(summary.totalIsFinal, true);
  assert.equal(summary.hasPending, false);

  const item10 = result.items.find((item) => item.id === 10);
  assert.equal(item10.status, 'matched');
  assert.equal(item10.supplierSku, 'DEMO-010');
  assert.equal(item10.unitPriceKopecks, 149000);
  assert.equal(item10.lineTotalKopecks, 596000);
  assert.equal(item10.isDemo, true);

  assert.deepEqual(order, snapshot);
  const original10 = order.items.find((item) => item.id === 10);
  assert.equal(original10.status, 'pending');
  assert.equal(order.paymentStatus, 'unpaid');
});

test('applyOverrides: состояния in_progress и completed дают тот же итог', () => {
  for (const id of ['in_progress', 'completed']) {
    const result = applyOverrides(order, stateById(id));
    assert.equal(result.totalKopecks, 13774600, `${id}: итог`);
    assert.equal(result.paymentStatus, 'paid', `${id}: статус оплаты`);
    assert.equal(computeSummary(result).totalIsFinal, true, `${id}: итог финальный`);
    assert.equal(computeSummary(result).totalKopecks, 13774600, `${id}: сводка`);
  }
});

test('applyOverrides: неизвестный id позиции бросает ошибку', () => {
  const badState = {
    payment: 'unpaid',
    overrides: { items: [{ id: 999, status: 'matched' }] },
  };
  assert.throws(() => applyOverrides(order, badState), /999|id/i);
});

test('buildInvoiceB64Path и buildInvoiceDownloadName: счёт заявки', () => {
  assert.equal(buildInvoiceB64Path(order.invoice), 'assets/invoice-demo.pdf.b64');
  assert.equal(buildInvoiceDownloadName(order.invoice), 'invoice-DEMO-853933.pdf');
  assert.throws(() => buildInvoiceB64Path({}));
  assert.throws(() => buildInvoiceDownloadName({}));
});
