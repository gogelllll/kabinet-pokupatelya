/**
 * Выбор демо-состояния кабинета покупателя по адресу страницы.
 * Модуль без DOM: работает с данными demo-states.json и строкой поиска.
 */

export const DEFAULT_STATE_IDS = ['matching', 'offer_ready', 'in_progress', 'completed'];

/**
 * Достаёт id состояния из строки поиска адреса.
 * Возвращает значение только если оно непустое и есть в validIds.
 * Иначе возвращает null. Строка передаётся с «?» или без неё.
 */
export function parseStateId(search, validIds = DEFAULT_STATE_IDS) {
  if (typeof search !== 'string' || search.length === 0) {
    return null;
  }
  const params = new URLSearchParams(search);
  const value = params.get('state');
  if (!value) {
    return null;
  }
  return validIds.includes(value) ? value : null;
}

/**
 * Возвращает id состояния по умолчанию.
 * Сначала берёт demoStates.defaultState, если такое состояние есть в списке.
 * Иначе ищет 'matching', иначе берёт первый id, иначе 'matching'.
 */
export function getDefaultStateId(demoStates) {
  const states = Array.isArray(demoStates?.states) ? demoStates.states : [];
  const ids = states.map((state) => state.id);
  if (demoStates?.defaultState && ids.includes(demoStates.defaultState)) {
    return demoStates.defaultState;
  }
  if (ids.includes('matching')) {
    return 'matching';
  }
  return ids.length > 0 ? ids[0] : 'matching';
}

/**
 * Находит объект состояния с данным id в demoStates.states.
 * Если id пустой или не найден, возвращает состояние по умолчанию.
 * Если состояний нет, возвращает null. Возвращает сам объект без копии.
 */
export function getStateDef(demoStates, id) {
  const states = Array.isArray(demoStates?.states) ? demoStates.states : [];
  if (states.length === 0) {
    return null;
  }
  const found = id ? states.find((state) => state.id === id) : null;
  if (found) {
    return found;
  }
  const defaultId = getDefaultStateId(demoStates);
  return states.find((state) => state.id === defaultId) ?? null;
}

/**
 * Возвращает краткий список состояний { id, label, description } в исходном порядке.
 * Поле overrides не включается, исходные данные не меняются.
 */
export function listStates(demoStates) {
  const states = Array.isArray(demoStates?.states) ? demoStates.states : [];
  return states.map(({ id, label, description }) => ({ id, label, description }));
}
