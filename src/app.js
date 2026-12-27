/**
 * Точка входа страницы кабинета покупателя.
 * Загружает данные заявки и демо-состояний, рисует экран и
 * обрабатывает переключение состояний и скачивание счёта.
 */

import { applyOverrides, computeSummary } from './order.js';
import { getStageView } from './statuses.js';
import {
  parseStateId,
  getDefaultStateId,
  getStateDef,
  listStates,
} from './state.js';
import { renderPage } from './render.js';
import { mountDemoPanel } from './demo-panel.js';

let baseOrder = null;
let demoStates = null;
let isDownloading = false;

/**
 * Загружает JSON с сервера без кэширования и проверяет ответ.
 * @param {string} url адрес запроса
 * @returns {Promise<object>} разобранные данные
 * @throws {Error} если ответ не ok или JSON не разбирается
 */
async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${url}: ${response.status}`);
  }
  return response.json();
}

/**
 * Показывает сообщение об ошибке загрузки в шапке заявки.
 * @param {Error} error причина ошибки
 * @returns {void}
 */
function showLoadError(error) {
  console.error(error);
  const header = document.getElementById('order-header');
  if (!header) return;
  header.innerHTML =
    '<div class="data-error" role="alert">' +
    '<h1>Заявка недоступна</h1>' +
    '<p>Не удалось загрузить данные заявки. Обновите страницу или попробуйте позже.</p>' +
    '</div>';
}

/**
 * Показывает временную строку загрузки в шапке заявки.
 * @returns {void}
 */
function showLoading() {
  const header = document.getElementById('order-header');
  if (!header) return;
  header.textContent = 'Загружаем заявку…';
}

/**
 * Собирает модель экрана для выбранного демо-состояния.
 * @param {string} stateId id состояния
 * @returns {{ order: object, stateDef: object, statusView: object,
 *   summary: object, stateId: string,
 *   states: Array<{ id: string, label: string, description: string }> }}
 */
function buildViewModel(stateId) {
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

/**
 * Возвращает или создаёт элемент статуса рядом с кнопкой счёта.
 * @param {HTMLButtonElement} button кнопка скачивания счёта
 * @returns {HTMLElement} элемент с ролью status
 */
function getInvoiceStatus(button) {
  const parent = button.parentElement;
  const existing = parent ? parent.querySelector('.invoice-status') : null;
  if (existing) return existing;
  const status = document.createElement('span');
  status.className = 'invoice-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  button.insertAdjacentElement('afterend', status);
  return status;
}

/**
 * Декодирует base64 счёта в байты PDF.
 * @param {string} base64 текст в base64
 * @returns {Uint8Array} байты файла
 * @throws {Error} если данные не похожи на PDF
 */
function decodeInvoice(base64) {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const isPdf =
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46;
  if (!isPdf) {
    throw new Error('Файл счёта не является PDF');
  }
  return bytes;
}

/**
 * Скачивает счёт: запрашивает .b64, декодирует PDF и отдаёт браузеру.
 * @param {HTMLButtonElement} button нажатая кнопка счёта
 * @returns {Promise<void>}
 */
async function downloadInvoice(button) {
  if (isDownloading) return;
  isDownloading = true;

  const originalLabel = button.textContent;
  const status = getInvoiceStatus(button);
  status.textContent = '';
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');

  try {
    const path = button.dataset.invoiceB64;
    const name = button.dataset.invoiceName;
    if (!path || !name) {
      throw new Error('Не указаны параметры счёта');
    }
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Не удалось загрузить счёт: ${response.status}`);
    }
    const text = await response.text();
    const bytes = decodeInvoice(text);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.style.display = 'none';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `Счёт скачан: ${name}`;
  } catch (error) {
    console.error(error);
    status.textContent = 'Не удалось подготовить счёт. Попробуйте ещё раз.';
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.textContent = originalLabel;
    isDownloading = false;
  }
}

/**
 * Привязывает обработчик скачивания к текущей кнопке счёта.
 * Кнопка пересоздаётся при каждом рендере, поэтому привязка повторяется.
 * @returns {void}
 */
function bindInvoiceButton() {
  const button = document.querySelector('[data-invoice-download]');
  if (!button) return;
  button.addEventListener('click', () => {
    downloadInvoice(button);
  });
}

/**
 * Меняет демо-состояние и перерисовывает страницу.
 * @param {string} id id состояния из списка demoStates
 * @returns {void}
 */
function selectState(id) {
  const allowed = listStates(demoStates).some((state) => state.id === id);
  if (!allowed) return;
  const params = new URLSearchParams(location.search);
  params.set('state', id);
  const nextUrl = `?${params.toString()}${location.hash}`;
  history.replaceState(null, '', nextUrl);
  renderState(id);
  const button = document.querySelector(`.demo-button[data-state-id="${id}"]`);
  if (button) {
    button.focus({ preventScroll: true });
  }
}

/**
 * Строит модель экрана и перерисовывает все контейнеры страницы.
 * @param {string} stateId id состояния
 * @returns {void}
 */
function renderState(stateId) {
  const vm = buildViewModel(stateId);
  renderPage(document, vm);
  mountDemoPanel(document, {
    states: vm.states,
    currentId: vm.stateId,
    onSelect: selectState,
  });
  bindInvoiceButton();
}

/**
 * Загружает данные и запускает страницу.
 * @returns {Promise<void>}
 */
async function init() {
  showLoading();
  try {
    const [order, states] = await Promise.all([
      fetchJson('data/order.json'),
      fetchJson('data/demo-states.json'),
    ]);
    baseOrder = order;
    demoStates = states;
    const initialId = parseStateId(location.search) ?? getDefaultStateId(demoStates);
    renderState(initialId);
  } catch (error) {
    showLoadError(error);
  }
}

init();
