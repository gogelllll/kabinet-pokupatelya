/**
 * Отрисовка HTML для страницы заявки.
 * Модуль без DOM: функции возвращают HTML-строки, renderPage заполняет контейнеры.
 * Все строки из данных экранируются через escapeHtml.
 */

import {
  formatKopecks,
  formatQuantity,
  formatCount,
  pluralize,
} from './format.js';
import {
  STAGES,
  PAYMENT_STATUSES,
  TRANSITIONS,
} from './statuses.js';
import {
  buildInvoiceB64Path,
  buildInvoiceDownloadName,
} from './order.js';

export const REPO_URL = 'https://github.com/gogelllll/kabinet-pokupatelya';

/**
 * Экранирует спецсимволы HTML в значении.
 * Пустое или отсутствующее значение превращается в пустую строку.
 *
 * @param {unknown} value значение для вывода в HTML
 * @returns {string} безопасная строка
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Декоративная иконка-галочка.
 * @returns {string} HTML SVG
 */
function iconCheck() {
  return '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

/**
 * Декоративная иконка-часы.
 * @returns {string} HTML SVG
 */
function iconClock() {
  return '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

/**
 * Декоративная иконка-предупреждение.
 * @returns {string} HTML SVG
 */
function iconWarning() {
  return '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 2l6 11H2L8 2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6.5v3.5M8 11.7v.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
}

/**
 * Декоративная иконка-информация.
 * @returns {string} HTML SVG
 */
function iconInfo() {
  return '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7.2v4M8 4.8v.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
}

/**
 * Шапка заявки: номер, плательщик, бейдж состояния.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderOrderHeader(vm) {
  const { order = {}, stateDef = {} } = vm ?? {};
  const stateId = escapeHtml(stateDef.id ?? '');
  const stateLabel = escapeHtml(stateDef.label ?? '');
  const payerName = escapeHtml(order.payer?.name ?? '');
  const number = escapeHtml(order.number ?? '');

  return [
    `<div class="order-head-row">`,
    `<h1>Заявка № ${number}</h1>`,
    `<span class="badge badge-state badge-state-${stateId}" data-state-id="${stateId}">${stateLabel}</span>`,
    `</div>`,
    `<p class="order-payer">Плательщик: ${payerName}</p>`,
    `<p class="order-note">Заявка от учебного покупателя. Данные вымышленные.</p>`,
  ].join('');
}

/**
 * Карточка статуса: шкала из 5 этапов и строка текущего/следующего этапа.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderStatusProgress(vm) {
  const { statusView, summary = {} } = vm ?? {};
  const steps = Array.isArray(statusView?.steps) ? statusView.steps : [];
  const matchedCount = summary.matchedCount ?? 0;
  const totalCount = summary.totalCount ?? 0;
  const totalWord = pluralize(totalCount, 'позиция', 'позиции', 'позиций');

  const stepItems = steps.map((step, index) => {
    const state = step.state === 'done' || step.state === 'current' ? step.state : 'todo';
    const ariaCurrent = state === 'current' ? ' aria-current="step"' : '';
    let marker;
    if (state === 'done') {
      marker = iconCheck();
    } else if (state === 'current') {
      marker = iconClock();
    } else {
      marker = String(index + 1);
    }
    return [
      `<li class="step step-${state}"${ariaCurrent}>`,
      `<span class="step-marker" aria-hidden="true">${marker}</span>`,
      `<div class="step-body">`,
      `<span class="step-title">${escapeHtml(step.label ?? '')}</span>`,
      `<p class="step-desc">${escapeHtml(step.description ?? '')}</p>`,
      `</div>`,
      `</li>`,
    ].join('');
  }).join('');

  const currentIndex = Number.isInteger(statusView?.currentIndex) ? statusView.currentIndex : 0;
  const currentStep = steps[currentIndex];
  const nextStep = steps[currentIndex + 1];

  let lines = '';
  const allDone = steps.length > 0 && steps.every((step) => step.state === 'done');
  if (allDone) {
    lines = '<p class="status-now">Заявка завершена: все позиции отгружены.</p>';
  } else {
    if (currentStep) {
      lines += `<p class="status-now">Сейчас идёт этап «${escapeHtml(currentStep.label ?? '')}».</p>`;
    }
    if (nextStep) {
      lines += `<p class="status-next">Дальше: «${escapeHtml(nextStep.label ?? '')}».</p>`;
    }
  }

  return [
    `<h2>Что происходит с заявкой</h2>`,
    `<p class="status-count">Подобрано ${escapeHtml(matchedCount)} из ${escapeHtml(totalCount)} ${escapeHtml(totalWord)}.</p>`,
    `<ol class="stepper">${stepItems}</ol>`,
    `<div class="status-lines">${lines}</div>`,
  ].join('');
}

/**
 * Карточка действия покупателя.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderActionCard(vm) {
  const { statusView = {} } = vm ?? {};
  const required = Boolean(statusView.actionRequired);
  const variantClass = required ? 'is-action' : 'is-calm';
  const icon = required ? iconWarning() : iconCheck();
  const cta = statusView.actionCta;

  const ctaHtml = cta
    ? `<a class="button button-primary" href="${escapeHtml(cta.target ?? '')}">${escapeHtml(cta.label ?? '')}</a>`
    : '';

  return [
    `<div class="action-card ${variantClass}">`,
    `<div class="action-icon" aria-hidden="true">${icon}</div>`,
    `<div class="action-body">`,
    `<h2>${escapeHtml(statusView.actionTitle ?? '')}</h2>`,
    `<p>${escapeHtml(statusView.actionText ?? '')}</p>`,
    ctaHtml,
    `</div>`,
    `</div>`,
  ].join('');
}

/**
 * Карточка итога.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderSummaryCard(vm) {
  const { order = {}, summary = {} } = vm ?? {};
  const items = Array.isArray(order.items) ? order.items : [];
  const demoIds = items.filter((item) => item && item.isDemo).map((item) => String(item.id));

  const countCaption = `${formatCount(summary.matchedCount ?? 0, summary.totalCount ?? 0)} оценены`;

  let noteHtml;
  if (summary.hasPending) {
    const pendingCount = summary.pendingCount ?? 0;
    const word = pluralize(pendingCount, 'позиция', 'позиции', 'позиций');
    noteHtml = `<p class="summary-warning">Итог может измениться: ${escapeHtml(pendingCount)} ${escapeHtml(word)} ещё без цены и не входит в итог.</p>`;
  } else {
    noteHtml = '<p class="summary-final">Все позиции оценены. Итог зафиксирован.</p>';
  }

  const demoHtml = demoIds.length > 0
    ? `<p class="summary-demo">В итог включена демо-цена позиции ${escapeHtml(demoIds.join(', '))}.</p>`
    : '';

  return [
    `<h2>Итог</h2>`,
    `<p class="summary-amount">${escapeHtml(formatKopecks(summary.totalKopecks ?? 0))}</p>`,
    `<p class="summary-caption">${escapeHtml(countCaption)}</p>`,
    noteHtml,
    demoHtml,
  ].join('');
}

/**
 * Карточка оплаты со статусом и кнопкой скачивания счёта.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderPaymentCard(vm) {
  const { order = {}, statusView = {}, summary = {} } = vm ?? {};
  const payment = statusView.payment ?? {};
  const paymentId = escapeHtml(payment.id ?? 'unpaid');
  const invoice = order.invoice ?? {};
  const invoiceNumber = escapeHtml(invoice.number ?? '');
  const b64Path = escapeHtml(buildInvoiceB64Path(invoice));
  const downloadName = escapeHtml(buildInvoiceDownloadName(invoice));

  const pendingNote = summary.hasPending
    ? '<p class="payment-pending">Счёт подготовлен по подобранным позициям. Итог может измениться после подбора оставшейся позиции.</p>'
    : '';

  return [
    `<h2>Оплата</h2>`,
    `<p><span class="badge badge-payment badge-payment-${paymentId}">${escapeHtml(payment.label ?? '')}</span></p>`,
    `<p class="payment-desc">${escapeHtml(payment.description ?? '')}</p>`,
    `<div class="invoice-box">`,
    `<p class="invoice-number">Счёт № ${invoiceNumber}</p>`,
    `<p class="invoice-kind">Учебный счёт</p>`,
    `<button type="button" class="button button-primary invoice-button" id="invoice-download" data-invoice-download data-invoice-b64="${b64Path}" data-invoice-name="${downloadName}">Скачать счёт PDF</button>`,
    `<p class="invoice-note">Учебный счёт. Не для реальных платежей.</p>`,
    `</div>`,
    pendingNote,
  ].join('');
}

/**
 * Список товарных позиций заявки.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderItemsList(vm) {
  const { order = {}, summary = {} } = vm ?? {};
  const items = Array.isArray(order.items) ? order.items : [];

  const totalCount = summary.totalCount ?? items.length;
  const matchedCount = summary.matchedCount ?? 0;
  const pendingCount = summary.pendingCount ?? 0;

  let meta = `${totalCount} ${pluralize(totalCount, 'позиция', 'позиции', 'позиций')}`;
  meta += `, ${matchedCount} ${pluralize(matchedCount, 'подобрана', 'подобраны', 'подобраны')}`;
  if (pendingCount > 0) {
    meta += `, ${pendingCount} ${pluralize(pendingCount, 'ожидает', 'ожидают', 'ожидают')} подбора`;
  }

  const itemsHtml = items.map((item) => {
    const isMatched = item.status === 'matched';
    const isDemo = Boolean(item.isDemo);
    const status = isMatched ? 'matched' : 'pending';
    const classes = ['item', `item-${status}`];
    if (isDemo) classes.push('item-demo');

    const badges = [];
    if (isMatched) {
      badges.push(`<span class="badge badge-ok">${iconCheck()}Подобрано</span>`);
    } else {
      badges.push(`<span class="badge badge-warn">${iconClock()}Ожидает подбора</span>`);
    }
    if (isDemo) {
      badges.push(`<span class="badge badge-info">${iconInfo()}Демо-цена</span>`);
    }

    const clientName = escapeHtml(item.clientName ?? '');
    let supplierHtml;
    if (isMatched) {
      supplierHtml = [
        `<p class="item-supplier-name">${escapeHtml(item.supplierName ?? '')}</p>`,
        `<p class="item-sku">Артикул: ${escapeHtml(item.supplierSku ?? '')}</p>`,
      ].join('');
    } else {
      supplierHtml = '<p class="item-pending-text">Подбираем товар. Цена и срок отгрузки появятся после подбора.</p>';
    }

    const quantity = formatQuantity(item.quantity, item.unit ?? '');
    let figuresHtml;
    let explanationHtml = '';
    if (isMatched) {
      figuresHtml = [
        `<dl class="item-figures">`,
        `<div class="figure"><dt>Количество</dt><dd>${escapeHtml(quantity)}</dd></div>`,
        `<div class="figure"><dt>Цена за единицу</dt><dd>${escapeHtml(formatKopecks(item.unitPriceKopecks))}</dd></div>`,
        `<div class="figure"><dt>Сумма по позиции</dt><dd>${escapeHtml(formatKopecks(item.lineTotalKopecks))}</dd></div>`,
        `<div class="figure"><dt>Срок отгрузки</dt><dd>${escapeHtml(item.shippingEta ?? '—')}</dd></div>`,
        `</dl>`,
      ].join('');
      if (isDemo) {
        explanationHtml = '<p class="item-demo-note">Демо-цена придумана для показа состояния прототипа.</p>';
      }
    } else {
      figuresHtml = [
        `<dl class="item-figures">`,
        `<div class="figure"><dt>Количество</dt><dd>${escapeHtml(quantity)}</dd></div>`,
        `<div class="figure"><dt>Цена за единицу</dt><dd>${escapeHtml(formatKopecks(null))}</dd></div>`,
        `<div class="figure"><dt>Сумма по позиции</dt><dd>${escapeHtml(formatKopecks(null))}</dd></div>`,
        `</dl>`,
      ].join('');
      explanationHtml = '<p class="item-pending-note">Позиция не входит в итог. Мы сообщим, когда подберём товар.</p>';
    }

    return [
      `<li class="${classes.join(' ')}" data-item-id="${escapeHtml(item.id)}" data-item-status="${escapeHtml(item.status ?? '')}">`,
      `<div class="item-head">`,
      `<span class="item-number">Позиция ${escapeHtml(item.id)}</span>`,
      `<span class="item-badges">${badges.join('')}</span>`,
      `</div>`,
      `<div class="item-names">`,
      `<div class="item-name"><span class="item-name-label">В заявке</span><p>${clientName}</p></div>`,
      `<div class="item-name"><span class="item-name-label">Предложение поставщика</span>${supplierHtml}</div>`,
      `</div>`,
      figuresHtml,
      explanationHtml,
      `</li>`,
    ].join('');
  }).join('');

  return [
    `<h2>Товарные позиции</h2>`,
    `<p class="items-meta">${escapeHtml(meta)}</p>`,
    `<ol class="items-list">${itemsHtml}</ol>`,
  ].join('');
}

/**
 * Блок реквизитов покупателя и плательщика.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderRequisites(vm) {
  const { order = {} } = vm ?? {};
  const payer = order.payer ?? {};

  return [
    `<div class="req-head">`,
    `<h2>Реквизиты покупателя и плательщика</h2>`,
    `<span class="badge badge-info">Учебные данные</span>`,
    `</div>`,
    `<p class="req-note">${escapeHtml(payer.note ?? '')}</p>`,
    `<dl class="req-list">`,
    `<div class="req-row"><dt>Покупатель и плательщик</dt><dd>${escapeHtml(payer.name ?? '')}</dd></div>`,
    `<div class="req-row"><dt>ИНН</dt><dd>${escapeHtml(payer.inn ?? '')}</dd></div>`,
    `<div class="req-row"><dt>КПП</dt><dd>${escapeHtml(payer.kpp ?? '')}</dd></div>`,
    `<div class="req-row"><dt>Адрес</dt><dd>${escapeHtml(payer.address ?? '')}</dd></div>`,
    `<div class="req-row"><dt>Email</dt><dd>${escapeHtml(payer.email ?? '')}</dd></div>`,
    `</dl>`,
  ].join('');
}

/**
 * Справочный блок о том, как меняется статус заявки.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderStatusHelp() {
  const stageLabelById = new Map(STAGES.map((stage) => [stage.id, stage.label]));

  const stagesHtml = STAGES.map((stage) => [
    `<li><strong>${escapeHtml(stage.label)}</strong><p>${escapeHtml(stage.description)}</p></li>`,
  ].join('')).join('');

  const transitionsHtml = TRANSITIONS.map((transition) => {
    const from = stageLabelById.get(transition.from) ?? transition.from;
    const to = stageLabelById.get(transition.to) ?? transition.to;
    return `<li>${escapeHtml(from)} → ${escapeHtml(to)}: ${escapeHtml(transition.label)}</li>`;
  }).join('');

  const paymentsHtml = PAYMENT_STATUSES.map((status) => (
    `<li><strong>${escapeHtml(status.label)}</strong>: ${escapeHtml(status.description)}</li>`
  )).join('');

  return [
    `<h2>Как меняется статус заявки</h2>`,
    `<p>Этапы показывают, как обрабатывается заявка. Оплата идёт отдельно: после оплаты заявка переходит в этап «Заявка в работе».</p>`,
    `<ol class="help-stages">${stagesHtml}</ol>`,
    `<ul class="transitions">${transitionsHtml}</ul>`,
    `<ul class="help-payments">${paymentsHtml}</ul>`,
  ].join('');
}

/**
 * Подвал страницы: пометка об учебных данных и ссылка на исходный код.
 *
 * @param {object} vm модель экрана
 * @returns {string} HTML
 */
export function renderFooterNote() {
  return [
    `<p>Учебный прототип. Реквизиты, счёт и демо-цены вымышлены. Счёт не предназначен для оплаты.</p>`,
    `<p><a href="${REPO_URL}" rel="noopener noreferrer">Исходный код на GitHub</a></p>`,
  ].join('');
}

/**
 * Находит элемент контейнера по id.
 *
 * @param {object} root корневой объект с getElementById или querySelector
 * @param {string} id идентификатор контейнера
 * @returns {object|null} элемент или null
 */
function findContainer(root, id) {
  if (!root) return null;
  if (typeof root.getElementById === 'function') {
    const element = root.getElementById(id);
    if (element) return element;
  }
  if (typeof root.querySelector === 'function') {
    return root.querySelector(`#${id}`);
  }
  return null;
}

/**
 * Заполняет контейнеры страницы HTML по модели экрана.
 * Отсутствующие контейнеры пропускаются. Контейнер #demo-panel не трогает.
 *
 * @param {object} root документ или его заглушка
 * @param {object} vm модель экрана
 */
export function renderPage(root, vm) {
  const targets = [
    ['order-header', renderOrderHeader],
    ['status-progress', renderStatusProgress],
    ['action-card', renderActionCard],
    ['summary-card', renderSummaryCard],
    ['payment-card', renderPaymentCard],
    ['items-list', renderItemsList],
    ['requisites', renderRequisites],
    ['status-help', renderStatusHelp],
    ['footer-note', renderFooterNote],
  ];

  for (const [id, render] of targets) {
    const container = findContainer(root, id);
    if (!container) continue;
    container.innerHTML = render(vm);
  }
}
