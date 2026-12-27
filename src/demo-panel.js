/**
 * Панель демо-режимов прототипа: переключатель учебных состояний экрана.
 * Модуль работает только с DOM, сетевых запросов нет.
 */

/**
 * Отрисовывает панель демо-режимов внутри контейнера.
 * Контейнер ищем так: если у `root` есть `getElementById`,
 * берём `root.getElementById('demo-panel')`, иначе сам `root`.
 * Если контейнер не найден или `states` пуст, ничего не рисуем.
 * Перед отрисовкой очищаем контейнер, повторный вызов
 * не дублирует разметку.
 * @param {Document|Element} root документ или элемент-контейнер
 * @param {{
 *   states: Array<{ id: string, label: string, description: string }>,
 *   currentId: string,
 *   onSelect?: (id: string) => void
 * }} options
 * @returns {void}
 */
export function mountDemoPanel(root, { states, currentId, onSelect }) {
  const container =
    typeof root.getElementById === 'function'
      ? root.getElementById('demo-panel')
      : root;
  if (!container || !Array.isArray(states) || states.length === 0) return;

  const inner = document.createElement('div');
  inner.className = 'demo-panel-inner';

  const textBlock = document.createElement('div');
  const title = document.createElement('p');
  title.className = 'demo-title';
  title.id = 'demo-title';
  title.textContent = 'Демо-режим прототипа';
  const note = document.createElement('p');
  note.className = 'demo-note';
  note.textContent =
    'Учебные данные. Состояния выдуманы, чтобы показать, как меняется интерфейс.';
  textBlock.append(title, note);

  const buttons = document.createElement('div');
  buttons.className = 'demo-buttons';
  buttons.setAttribute('role', 'group');
  buttons.setAttribute('aria-labelledby', 'demo-title');

  for (const state of states) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'demo-button';
    button.textContent = state.label;
    button.dataset.stateId = state.id;
    if (state.description) {
      button.title = state.description;
    }
    const isCurrent = state.id === currentId;
    button.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    if (isCurrent) {
      button.classList.add('is-active');
    }
    button.addEventListener('click', () => {
      if (typeof onSelect === 'function') {
        onSelect(state.id);
      }
    });
    buttons.append(button);
  }

  inner.append(textBlock, buttons);
  container.replaceChildren(inner);
}