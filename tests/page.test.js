import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  renderOrderHeader,
  renderStatusProgress,
  renderActionCard,
  renderSummaryCard,
  renderPaymentCard,
  renderItemsList,
  renderRequisites,
  renderStatusHelp,
  renderFooterNote,
  renderPage,
} from '../src/render.js';
import { applyOverrides, computeSummary } from '../src/order.js';
import { getStageView } from '../src/statuses.js';
import { getStateDef, listStates } from '../src/state.js';

const rootPath = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));

const indexHtml = readFileSync(rootPath('index.html'), 'utf8');
const stylesCss = readFileSync(rootPath('assets/styles.css'), 'utf8');
const baseOrder = JSON.parse(readFileSync(rootPath('data/order.json'), 'utf8'));
const demoStates = JSON.parse(readFileSync(rootPath('data/demo-states.json'), 'utf8'));

const PAGE_IDS = [
  'demo-panel',
  'main',
  'order-header',
  'status-progress',
  'action-card',
  'items-list',
  'requisites',
  'status-help',
  'summary-card',
  'payment-card',
  'footer-note',
];

const RENDER_FUNCTIONS = [
  renderOrderHeader,
  renderStatusProgress,
  renderActionCard,
  renderSummaryCard,
  renderPaymentCard,
  renderItemsList,
  renderRequisites,
  renderStatusHelp,
  renderFooterNote,
];

const ZERO_PRICE = /(?:^|[^\d])0\u00A0₽/;

function buildVm(stateId) {
  const stateDef = getStateDef(demoStates, stateId);
  const order = applyOverrides(baseOrder, stateDef);
  const summary = computeSummary(order);
  const statusView = getStageView(stateDef.stage, stateDef.payment);
  const states = listStates(demoStates);
  return {
    order,
    stateDef,
    statusView,
    summary,
    stateId: stateDef.id,
    states,
  };
}

function renderAll(vm) {
  return RENDER_FUNCTIONS.map((render) => render(vm)).join('\n');
}

function itemBlock(html, id) {
  const marker = `data-item-id="${id}"`;
  const start = html.indexOf(marker);
  assert.ok(start !== -1, `нет позиции ${id}`);
  const end = html.indexOf('</li>', start);
  assert.ok(end !== -1, `нет закрытия позиции ${id}`);
  return html.slice(start, end + '</li>'.length);
}

test('index.html: все контейнеры, язык, skip-link, module-скрипт и стили без внешних URL', () => {
  for (const id of PAGE_IDS) {
    assert.ok(indexHtml.includes(`id="${id}"`), `нет id="${id}"`);
  }
  assert.ok(indexHtml.includes('lang="ru"'));
  assert.ok(indexHtml.includes('skip-link'));
  assert.ok(indexHtml.includes('src/app.js'));
  assert.ok(/<script[^>]*type="module"[^>]*src="src\/app\.js"/.test(indexHtml));
  assert.ok(indexHtml.includes('assets/styles.css'));
  assert.ok(!indexHtml.includes('http://'));
  assert.ok(!indexHtml.includes('https://'));
});

test('assets/styles.css и favicon.svg: нет внешних ссылок и опасных правил', () => {
  assert.ok(stylesCss.length > 0);
  assert.ok(!stylesCss.includes('http://'));
  assert.ok(!stylesCss.includes('https://'));
  assert.ok(!stylesCss.includes('@import'));
  assert.ok(!/transition\s*:\s*all/.test(stylesCss));
  assert.ok(!/outline\s*:\s*none/.test(stylesCss));

  const faviconPath = rootPath('assets/favicon.svg');
  assert.ok(existsSync(faviconPath), 'нет assets/favicon.svg');
  const favicon = readFileSync(faviconPath, 'utf8');
  assert.ok(favicon.includes('<svg'));
});

test('src/*.js: нет внешних URL, кроме REPO_URL в render.js', () => {
  const srcDir = rootPath('src');
  const files = readdirSync(srcDir).filter((name) => name.endsWith('.js'));
  assert.ok(files.length > 0);

  for (const name of files) {
    const text = readFileSync(rootPath(`src/${name}`), 'utf8');
    const urls = text.match(/https?:\/\//g) ?? [];
    if (name === 'render.js') {
      assert.equal(urls.length, 1, 'в render.js должен быть ровно один URL');
      const urlMatch = text.match(/https?:\/\/[^\s'"]+/);
      assert.ok(urlMatch, 'URL в render.js не найден');
      assert.equal(urlMatch[0], 'https://github.com/gogelllll/kabinet-pokupatelya');
    } else {
      assert.equal(urls.length, 0, `внешний URL в src/${name}`);
    }
  }
});

test('рендер всех 4 состояний: нет undefined/NaN/null и нулевой цены', () => {
  for (const stateId of ['matching', 'offer_ready', 'in_progress', 'completed']) {
    const vm = buildVm(stateId);
    const html = renderAll(vm);

    assert.ok(!html.includes('undefined'), `undefined в состоянии ${stateId}`);
    assert.ok(!html.includes('NaN'), `NaN в состоянии ${stateId}`);
    assert.ok(!html.includes('null'), `null в состоянии ${stateId}`);
    assert.ok(!ZERO_PRICE.test(html), `0 ₽ в состоянии ${stateId}`);
  }
});

test('состояние matching: 10 позиций, десятая без цены, итог предварительный', () => {
  const vm = buildVm('matching');
  const header = renderOrderHeader(vm);
  const items = renderItemsList(vm);
  const summary = renderSummaryCard(vm);
  const payment = renderPaymentCard(vm);
  const action = renderActionCard(vm);

  assert.ok(header.includes('853933'));
  assert.ok(header.includes('ООО Учебный покупатель'));

  assert.equal(items.split('data-item-id=').length - 1, 10);

  const tenth = itemBlock(items, '10');
  assert.ok(tenth.includes('Ожидает подбора'));
  assert.ok(tenth.includes('—'));
  assert.ok(!tenth.includes('0\u00A0₽'));
  assert.ok(!tenth.includes('Бесплатно'));

  assert.ok(summary.includes('131\u00A0786\u00A0₽'));
  assert.ok(summary.includes('Итог может измениться'));

  assert.ok(payment.includes('Не оплачено'));
  assert.ok(payment.includes('DEMO-853933'));
  assert.ok(payment.includes('data-invoice-download'));

  assert.ok(action.includes('is-calm'));
  assert.ok(action.includes('Действий не требуется'));
});

test('состояние offer_ready: все позиции оценены, демо-цена, ожидание оплаты', () => {
  const vm = buildVm('offer_ready');
  const summary = renderSummaryCard(vm);
  const items = renderItemsList(vm);
  const payment = renderPaymentCard(vm);
  const action = renderActionCard(vm);

  assert.ok(summary.includes('137\u00A0746\u00A0₽'));
  assert.ok(summary.includes('Все позиции оценены'));
  assert.ok(summary.includes('демо-цена'));

  assert.ok(items.includes('Демо-цена'));

  assert.ok(payment.includes('Ожидает оплаты'));
  assert.ok(payment.includes('data-invoice-download'));

  assert.ok(action.includes('is-action'));
  assert.ok(action.includes('Нужно ваше действие'));
  assert.ok(action.includes('href="#payment-card"'));
  assert.ok(action.includes('Перейти к счёту'));
});

test('состояния in_progress и completed: оплачено, кнопка счёта есть, итог 137 746 ₽', () => {
  for (const stateId of ['in_progress', 'completed']) {
    const vm = buildVm(stateId);
    const summary = renderSummaryCard(vm);
    const payment = renderPaymentCard(vm);

    assert.ok(payment.includes('Оплачено'), `нет «Оплачено» в ${stateId}`);
    assert.ok(payment.includes('data-invoice-download'), `нет кнопки счёта в ${stateId}`);
    assert.ok(summary.includes('137\u00A0746\u00A0₽'), `неверный итог в ${stateId}`);
  }
});

test('состояние completed: строка завершения, без «Дальше», все шаги step-done', () => {
  const vm = buildVm('completed');
  const html = renderStatusProgress(vm);

  assert.ok(html.includes('Заявка завершена: все позиции отгружены.'));
  assert.ok(!html.includes('Дальше:'));
  assert.ok(!html.includes('step-current'));
  assert.ok(!html.includes('aria-current="step"'));
  assert.equal(html.split('step-done').length - 1, 5);
});

test('renderOrderHeader экранирует номер заявки', () => {
  const vm = buildVm('matching');
  vm.order.number = '<b>';
  const html = renderOrderHeader(vm);

  assert.ok(!html.includes('<b>'));
  assert.ok(html.includes('&lt;b&gt;'));
});

test('renderPage заполняет 9 контейнеров и не трогает demo-panel', () => {
  const filledIds = [
    'order-header',
    'status-progress',
    'action-card',
    'summary-card',
    'payment-card',
    'items-list',
    'requisites',
    'status-help',
    'footer-note',
  ];
  const containers = Object.fromEntries(
    filledIds.map((id) => [id, { innerHTML: '' }]),
  );
  const requestedIds = [];
  const root = {
    getElementById(id) {
      requestedIds.push(id);
      return containers[id] ?? null;
    },
  };

  renderPage(root, buildVm('offer_ready'));

  for (const id of filledIds) {
    assert.ok(containers[id].innerHTML.length > 0, `контейнер ${id} пуст`);
  }
  assert.ok(!requestedIds.includes('demo-panel'));
});
