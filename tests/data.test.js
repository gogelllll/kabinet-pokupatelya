import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { STAGES, PAYMENT_STATUSES } from '../src/statuses.js';

const dataOrderPath = fileURLToPath(new URL('../data/order.json', import.meta.url));
const materialsOrderPath = fileURLToPath(new URL('../materials/order.json', import.meta.url));
const demoStatesPath = fileURLToPath(new URL('../data/demo-states.json', import.meta.url));
const invoiceB64Path = fileURLToPath(new URL('../assets/invoice-demo.pdf.b64', import.meta.url));
const invoicePdfPath = fileURLToPath(new URL('../materials/invoice-demo.pdf', import.meta.url));
const packagePath = fileURLToPath(new URL('../package.json', import.meta.url));

const STAGE_IDS = STAGES.map((stage) => stage.id);
const PAYMENT_IDS = PAYMENT_STATUSES.map((status) => status.id);

test('data/order.json: валидный JSON и совпадает с materials/order.json', () => {
  const order = JSON.parse(readFileSync(dataOrderPath, 'utf8'));
  const materialsOrder = JSON.parse(readFileSync(materialsOrderPath, 'utf8'));

  assert.deepEqual(order, materialsOrder);
  assert.equal(order.number, '853933');
  assert.equal(order.currency, 'RUB');
  assert.equal(order.items.length, 10);
  assert.equal(order.paymentStatus, 'unpaid');
  assert.equal(order.invoice.number, 'DEMO-853933');
  assert.equal(order.payer.isFictional, true);
});

test('data/demo-states.json: 4 состояния в порядке и допустимые этапы/оплаты', () => {
  const demo = JSON.parse(readFileSync(demoStatesPath, 'utf8'));

  assert.equal(demo.defaultState, 'matching');
  assert.equal(demo.states.length, 4);
  assert.deepEqual(
    demo.states.map((state) => state.id),
    ['matching', 'offer_ready', 'in_progress', 'completed'],
  );

  for (const state of demo.states) {
    assert.ok(STAGE_IDS.includes(state.stage), `неизвестный этап: ${state.stage}`);
    assert.ok(PAYMENT_IDS.includes(state.payment), `неизвестная оплата: ${state.payment}`);
  }

  const byId = Object.fromEntries(demo.states.map((state) => [state.id, state]));
  assert.deepEqual(byId.matching.overrides, {});

  for (const id of ['offer_ready', 'in_progress', 'completed']) {
    const items = byId[id].overrides.items;
    assert.ok(Array.isArray(items), `overrides.items нет у ${id}`);
    assert.equal(items.length, 1, `в overrides.items должна быть 1 позиция у ${id}`);
    const patch = items[0];
    assert.equal(patch.id, 10);
    assert.equal(patch.status, 'matched');
    assert.equal(patch.isDemo, true);
    assert.equal(patch.unitPriceKopecks, 149000);
    assert.equal(patch.lineTotalKopecks, 596000);
    assert.equal(patch.lineTotalKopecks, 4 * patch.unitPriceKopecks);
  }
});

test('assets/invoice-demo.pdf.b64: одна строка, валидный PDF, длина и SHA-256', () => {
  assert.ok(existsSync(invoiceB64Path), 'нет файла assets/invoice-demo.pdf.b64');
  const text = readFileSync(invoiceB64Path, 'utf8');

  assert.ok(text.length > 0);
  assert.ok(!/\s/.test(text), 'в base64 не должно быть пробелов и переводов строк');

  const bytes = Buffer.from(text, 'base64');
  assert.equal(bytes.subarray(0, 4).toString('latin1'), '%PDF');
  assert.equal(bytes.length, 79481);

  const hash = createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash, '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd');

  if (existsSync(invoicePdfPath)) {
    const pdfBytes = readFileSync(invoicePdfPath);
    assert.ok(bytes.equals(pdfBytes), 'base64 не совпадает с materials/invoice-demo.pdf');
  }
});

test('package.json: ESM, тест через node --test, без зависимостей', () => {
  const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));

  assert.equal(pkg.type, 'module');
  assert.equal(typeof pkg.scripts?.test, 'string');
  assert.ok(pkg.scripts.test.includes('node --test'));
  assert.ok(
    pkg.dependencies === undefined || Object.keys(pkg.dependencies).length === 0,
    'dependencies должны отсутствовать или быть пустыми',
  );
});
