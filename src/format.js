/**
 * Чистые функции форматирования сумм, количества и подписей.
 * Не используют DOM и не зависят от локали браузера.
 */

const NBSP = '\u00A0';

/**
 * Группирует целую часть числа по три цифры неразрывным пробелом.
 *
 * @param {number} value неотрицательное целое число
 * @returns {string} строка с разделителями тысяч
 */
function groupDigits(value) {
  const digits = String(value);
  let result = '';
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) {
      result += NBSP;
    }
    result += digits[i];
  }
  return result;
}

/**
 * Форматирует сумму в копейках в рубли со знаком рубля.
 * Дробная часть выводится только при ненулевых копейках.
 *
 * @param {number|null|undefined} kopecks сумма в копейках
 * @returns {string} строка вида '1\u00A0234,56\u00A0₽' или '—' для пустого значения
 */
export function formatKopecks(kopecks) {
  if (kopecks === null || kopecks === undefined) {
    return '—';
  }

  const sign = kopecks < 0 ? '-' : '';
  const abs = Math.abs(kopecks);
  const rubles = Math.floor(abs / 100);
  const rest = abs % 100;

  let text = groupDigits(rubles);
  if (rest !== 0) {
    text += ',' + String(rest).padStart(2, '0');
  }

  return sign + text + NBSP + '₽';
}

/**
 * Форматирует количество с единицей измерения.
 *
 * @param {number|string|null|undefined} quantity количество
 * @param {string} unit единица измерения
 * @returns {string} строка вида '8\u00A0шт.' или '—' для пустого значения
 */
export function formatQuantity(quantity, unit) {
  if (quantity === null || quantity === undefined) {
    return '—';
  }
  return `${quantity}${NBSP}${unit}`;
}

/**
 * Выбирает русскую форму слова по числу.
 *
 * @param {number} n число
 * @param {string} one форма для 1, 21, 101 и т. п.
 * @param {string} few форма для 2–4, 22–24 и т. п.
 * @param {string} many форма для 0, 5–20, 25–30 и т. п.
 * @returns {string} выбранная форма
 */
export function pluralize(n, one, few, many) {
  const abs = Math.abs(n);
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return many;
  }
  const mod10 = abs % 10;
  if (mod10 === 1) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return few;
  }
  return many;
}

/**
 * Возвращает строку «сколько из скольки позиций» в родительном падеже.
 * Форма слова зависит от общего числа total.
 *
 * @param {number} n число обработанных позиций
 * @param {number} total общее число позиций
 * @returns {string} строка вида '9 из 10 позиций'
 */
export function formatCount(n, total) {
  const form = total % 10 === 1 && total % 100 !== 11 ? 'позиции' : 'позиций';
  return `${n} из ${total} ${form}`;
}
