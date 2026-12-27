/**
 * Чистые функции для работы с заявкой покупателя.
 * Не используют DOM и не мутируют входные данные.
 */

/**
 * Считает сводку по позициям заявки.
 * Подобранной считается позиция со статусом 'matched' и заполненным lineTotalKopecks.
 * Ожидающей считается позиция со статусом 'pending' или с пустым lineTotalKopecks
 * при статусе, отличном от 'matched'.
 *
 * @param {object} order заявка с массивом items
 * @returns {{matchedCount: number, pendingCount: number, totalCount: number,
 *   totalKopecks: number, hasPending: boolean, totalIsFinal: boolean}}
 */
export function computeSummary(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  let matchedCount = 0;
  let pendingCount = 0;
  let totalKopecks = 0;

  for (const item of items) {
    if (item.status === 'matched' && item.lineTotalKopecks !== null && item.lineTotalKopecks !== undefined) {
      matchedCount += 1;
      totalKopecks += item.lineTotalKopecks;
    } else if (item.status === 'pending' || (item.status !== 'matched' && item.lineTotalKopecks === null)) {
      pendingCount += 1;
    }
  }

  const totalCount = items.length;

  return {
    matchedCount,
    pendingCount,
    totalCount,
    totalKopecks,
    hasPending: pendingCount > 0,
    totalIsFinal: pendingCount === 0 && matchedCount === totalCount && totalCount > 0,
  };
}

/**
 * Возвращает новую глубокую копию заявки с применёнными overrides из состояния демо.
 * Исходные order и stateDef не изменяются.
 *
 * @param {object} order исходная заявка
 * @param {object} stateDef описание состояния из demo-states.json
 * @returns {object} новая заявка с обновлёнными производными полями
 * @throws {Error} если override ссылается на неизвестный id позиции
 */
export function applyOverrides(order, stateDef) {
  const copy = structuredClone(order);
  const overrides = stateDef?.overrides ?? {};
  const itemOverrides = Array.isArray(overrides.items) ? overrides.items : [];

  for (const patch of itemOverrides) {
    const target = copy.items.find((item) => item.id === patch.id);
    if (!target) {
      throw new Error(`Неизвестный id позиции: ${patch.id}`);
    }
    Object.assign(target, structuredClone(patch));
  }

  if (stateDef && stateDef.payment !== undefined && stateDef.payment !== null) {
    copy.paymentStatus = stateDef.payment;
  }

  const summary = computeSummary(copy);
  copy.processedCount = summary.matchedCount;
  copy.totalCount = summary.totalCount;
  copy.totalKopecks = summary.totalKopecks;

  return copy;
}

/**
 * Проверяет корректность полей позиции в зависимости от статуса.
 *
 * @param {object} item позиция заявки
 * @returns {boolean} true, если позиция заполнена корректно
 */
export function validateLine(item) {
  if (!item || typeof item !== 'object') {
    return false;
  }

  if (item.status === 'pending') {
    return item.unitPriceKopecks === null
      && item.lineTotalKopecks === null
      && item.supplierName === null;
  }

  if (item.status === 'matched') {
    return Number.isInteger(item.quantity)
      && Number.isInteger(item.unitPriceKopecks)
      && Number.isInteger(item.lineTotalKopecks)
      && item.unitPriceKopecks >= 0
      && item.lineTotalKopecks === item.quantity * item.unitPriceKopecks;
  }

  return false;
}

/**
 * Возвращает путь к .b64-файлу счёта относительно корня прототипа.
 *
 * @param {object} invoice объект счёта из заявки
 * @returns {string} путь вида 'assets/<filename>.b64'
 * @throws {Error} если счёт или его filename отсутствуют
 */
export function buildInvoiceB64Path(invoice) {
  if (!invoice || !invoice.filename) {
    throw new Error('Не указан файл счёта');
  }
  return 'assets/' + invoice.filename + '.b64';
}

/**
 * Возвращает имя файла для скачивания счёта.
 *
 * @param {object} invoice объект счёта из заявки
 * @returns {string} имя вида 'invoice-<number>.pdf'
 * @throws {Error} если счёт или его номер отсутствуют
 */
export function buildInvoiceDownloadName(invoice) {
  if (!invoice || invoice.number === undefined || invoice.number === null) {
    throw new Error('Не указан номер счёта');
  }
  return 'invoice-' + invoice.number + '.pdf';
}
