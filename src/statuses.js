/**
 * Справочники статусов кабинета покупателя: этапы обработки заявки,
 * статусы оплаты и переходы между этапами. Модуль без DOM.
 */

export const STAGES = [
  {
    id: 'received',
    label: 'Заявка получена',
    description: 'Заявка зарегистрирована в компании.',
  },
  {
    id: 'matching',
    label: 'Подбираем товары',
    description: 'Ищем товары поставщиков по позициям.',
  },
  {
    id: 'offer_ready',
    label: 'Предложение готово',
    description: 'Все позиции оценены, цены известны.',
  },
  {
    id: 'in_progress',
    label: 'Заявка в работе',
    description: 'Оплата получена, идёт сборка и отгрузка.',
  },
  {
    id: 'completed',
    label: 'Заявка завершена',
    description: 'Все позиции отгружены.',
  },
];

export const PAYMENT_STATUSES = [
  {
    id: 'unpaid',
    label: 'Не оплачено',
    description: 'Оплата пока не требуется: идёт подбор товаров. Счёт можно скачать сейчас.',
  },
  {
    id: 'awaiting_payment',
    label: 'Ожидает оплаты',
    description: 'Проверьте предложение и оплатите счёт.',
  },
  {
    id: 'paid',
    label: 'Оплачено',
    description: 'Платёж получен, заявка передана в работу.',
  },
];

export const TRANSITIONS = [
  { from: 'received', to: 'matching', label: 'Заявку взяли в работу' },
  { from: 'matching', to: 'offer_ready', label: 'Подобраны все позиции' },
  { from: 'offer_ready', to: 'in_progress', label: 'Покупатель оплатил счёт' },
  { from: 'in_progress', to: 'completed', label: 'Все позиции отгружены' },
];

const ACTION_BY_STAGE = {
  received: {
    actionRequired: false,
    actionTitle: 'Действий не требуется',
    actionText: 'Мы приняли заявку и скоро начнём подбор товаров.',
    actionCta: null,
  },
  matching: {
    actionRequired: false,
    actionTitle: 'Действий не требуется',
    actionText:
      'Мы подбираем товары поставщиков. Когда все позиции будут оценены, пришлём предложение и счёт.',
    actionCta: null,
  },
  offer_ready: {
    actionRequired: true,
    actionTitle: 'Нужно ваше действие',
    actionText: 'Проверьте предложение и оплатите счёт.',
    actionCta: { label: 'Перейти к счёту', target: '#payment-card' },
  },
  in_progress: {
    actionRequired: false,
    actionTitle: 'Действий не требуется',
    actionText: 'Оплата получена. Мы собираем и отгружаем товары, сроки указаны в позициях.',
    actionCta: null,
  },
  completed: {
    actionRequired: false,
    actionTitle: 'Действий не требуется',
    actionText: 'Заявка выполнена. Все позиции отгружены.',
    actionCta: null,
  },
};

/**
 * Возвращает индекс этапа в STAGES или -1, если этап неизвестен.
 * @param {string} id
 * @returns {number}
 */
export function stageIndex(id) {
  return STAGES.findIndex((stage) => stage.id === id);
}

/**
 * Проверяет, что подобраны все позиции заявки.
 * @param {number} matchedCount
 * @param {number} totalCount
 * @returns {boolean}
 */
export function isOfferComplete(matchedCount, totalCount) {
  return totalCount > 0 && matchedCount === totalCount;
}

/**
 * Собирает представление этапа и шкалы оплаты для экрана.
 * Неизвестный этап считается первым, неизвестная оплата — 'unpaid'.
 * Для завершённой заявки все шаги помечены как 'done', currentIndex равен 4.
 * Исходные массивы не изменяются.
 * @param {string} stageId
 * @param {string} paymentStatus
 * @returns {{
 *   currentIndex: number,
 *   steps: Array<{ id: string, label: string, description: string, state: 'done'|'current'|'todo' }>,
 *   actionRequired: boolean,
 *   actionTitle: string,
 *   actionText: string,
 *   actionCta: { label: string, target: string } | null,
 *   payment: { id: string, label: string, description: string }
 * }}
 */
export function getStageView(stageId, paymentStatus) {
  const foundIndex = stageIndex(stageId);
  const currentIndex = foundIndex === -1 ? 0 : foundIndex;
  const current = STAGES[currentIndex];

  const isCompleted = current.id === 'completed';
  const steps = STAGES.map((stage, index) => {
    let state = 'todo';
    if (isCompleted || index < currentIndex) state = 'done';
    else if (index === currentIndex) state = 'current';
    return { ...stage, state };
  });

  const action = ACTION_BY_STAGE[current.id];
  const payment = PAYMENT_STATUSES.find((item) => item.id === paymentStatus) ?? PAYMENT_STATUSES[0];

  return {
    currentIndex,
    steps,
    actionRequired: action.actionRequired,
    actionTitle: action.actionTitle,
    actionText: action.actionText,
    actionCta: action.actionCta ? { ...action.actionCta } : null,
    payment: { ...payment },
  };
}
