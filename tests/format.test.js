import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatKopecks,
  formatQuantity,
  pluralize,
  formatCount,
} from '../src/format.js';

const NBSP = '\u00A0';

test('formatKopecks возвращает тире для пустых значений', () => {
  assert.equal(formatKopecks(null), '—');
  assert.equal(formatKopecks(undefined), '—');
});

test('formatKopecks форматирует целые рубли', () => {
  assert.equal(formatKopecks(13178600), `131${NBSP}786${NBSP}₽`);
  assert.equal(formatKopecks(203800), `2${NBSP}038${NBSP}₽`);
  assert.equal(formatKopecks(90500), `905${NBSP}₽`);
  assert.equal(formatKopecks(149000), `1${NBSP}490${NBSP}₽`);
  assert.equal(formatKopecks(596000), `5${NBSP}960${NBSP}₽`);
  assert.equal(formatKopecks(0), `0${NBSP}₽`);
});

test('formatKopecks выводит копейки при ненулевой дробной части', () => {
  assert.equal(formatKopecks(123456), `1${NBSP}234,56${NBSP}₽`);
});

test('formatQuantity подставляет неразрывный пробел и тире для пустых значений', () => {
  assert.equal(formatQuantity(8, 'шт.'), `8${NBSP}шт.`);
  assert.equal(formatQuantity(null, 'шт.'), '—');
  assert.equal(formatQuantity(undefined, 'шт.'), '—');
});

test('pluralize выбирает русскую форму слова', () => {
  const forms = ['позиция', 'позиции', 'позиций'];
  assert.equal(pluralize(0, ...forms), 'позиций');
  assert.equal(pluralize(1, ...forms), 'позиция');
  assert.equal(pluralize(2, ...forms), 'позиции');
  assert.equal(pluralize(5, ...forms), 'позиций');
  assert.equal(pluralize(11, ...forms), 'позиций');
  assert.equal(pluralize(12, ...forms), 'позиций');
  assert.equal(pluralize(21, ...forms), 'позиция');
  assert.equal(pluralize(22, ...forms), 'позиции');
  assert.equal(pluralize(101, ...forms), 'позиция');
  assert.equal(pluralize(111, ...forms), 'позиций');
});

test('formatCount возвращает строку «сколько из скольки»', () => {
  assert.equal(formatCount(9, 10), '9 из 10 позиций');
  assert.equal(formatCount(1, 1), '1 из 1 позиции');
  assert.equal(formatCount(1, 21), '1 из 21 позиции');
  assert.equal(formatCount(2, 22), '2 из 22 позиций');
});
