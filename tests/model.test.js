'use strict';
// Из корня проекта запустите node --test tests/model.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { preset, solve, countries, currencies, digits } = require('../dist/engine.js');

function example(overrides = {}) {
  const trip = preset('USD', 'TRY');
  for (const via of trip.via) via.active = false;
  Object.assign(trip.points[0], { rate: 9, fee: 0, travel: 0 });
  Object.assign(trip.points[1], { rate: 9.5, fee: 0, travel: 0 });
  Object.assign(trip.points[2], { rate: 10, fee: 2, travel: 20 });
  return { ...trip, budget: 100, ...overrides };
}

function addEuro(trip) {
  const euro = trip.via.find(m => m.code === 'EUR');
  Object.assign(euro, { rate: 2, fee: 1, active: true });
  trip.points.forEach((point, i) => { point.cross.EUR = [4, 4, 5.1][i]; });
}

test('Пример поездки в Турцию учитывает разницу курсов, комиссию и дорогу', () => {
  const result = solve({ ...preset('USD', 'TRY'), budget: 1000 });
  assert.equal(result.rows.length, 9);
  assert.equal(result.baseline.net, 37125);
  assert.equal(result.selected.id, 2);
  assert.equal(result.selected.mid, null);
  assert.equal(result.selected.travel, 150);
  assert.equal(result.selected.net, 40350);
  assert.equal(result.selected.saving, 3225);
});

test('Выгоду определяет чистая выплата, при равенстве выигрывает простой маршрут', () => {
  const trip = example();
  const result = solve(trip);
  assert.deepEqual(result.options.map(r => [r.id, r.net]), [[2, 960], [1, 950], [0, 900]]);
  assert.equal(result.top.saving, 60);
  trip.points[2].travel = 30;
  assert.equal(solve(trip).selected.id, 1);
  trip.points[2].travel = 29.99;
  assert.equal(solve(trip).selected.net, 950.01);
});

test('Удобство выбирает ближайший вариант, а максимальная выплата остаётся доступна', () => {
  const trip = example({ priority: 'comfort' });
  assert.equal(solve(trip).selected.id, 1);
  trip.stay = 'apartment';
  const result = solve(trip);
  assert.equal(result.selected.id, 0);
  assert.equal(result.top.id, 2);
  assert.ok(result.rows.every(r => r.id !== 1));
  assert.equal(result.bargain(1), null);
});

test('Для первых расходов обменивается только необходимая часть бюджета', () => {
  const result = solve(example({ need: 180 }));
  assert.deepEqual(result.selected.parts.map(p => [p.id, p.input, p.net]), [[0, 20, 180], [2, 80, 764]]);
  assert.equal(result.selected.net, 944);
  assert.equal(result.selected.saving, 44);
  assert.equal(result.selected.travel, 20);
  assert.equal(result.bargain(0).rate, 9.44);
  assert.equal(result.bargain(1).input, 80);
  assert.equal(result.bargain(1).rate, 9.55);
});

test('Минимальная сумма обмена округляется вверх, выплата вниз', () => {
  const { selected } = solve(example({ need: 181 }));
  assert.deepEqual(selected.parts.map(p => [p.input, p.net]), [[20.12, 181.08], [79.88, 762.82]]);
  assert.equal(selected.net, 943.9);
});

test('Расход на проезд учитывается в минимуме на руках в аэропорту', () => {
  const trip = example({ need: 180 });
  trip.points[0].travel = 9;
  const { selected } = solve(trip);
  assert.equal(selected.parts[0].input, 21);
  assert.equal(selected.parts[0].net, 180);
  assert.equal(selected.travel, 29);
  assert.equal(selected.net, 934.2);
});

test('При полном расходе бюджета в аэропорту нет второго обмена или повторных затрат', () => {
  const { selected, rows } = solve(example({ need: 900 }));
  assert.equal(rows.length, 1);
  assert.equal(selected.parts.length, 1);
  assert.equal(selected.net, 900);
  assert.equal(selected.travel, 0);
});

test('Требование сверх доступной суммы не даёт ложной рекомендации', () => {
  const result = solve(example({ need: 900.01 }));
  assert.equal(result.maxCash.net, 900);
  assert.equal(result.selected, undefined);
  assert.equal(result.bargain(0), null);
  assert.ok(result.rows.every(r => !r.valid));
});

test('Двойной обмен удерживает комиссии на обоих шагах и оплачивает одну поездку', () => {
  const trip = example();
  addEuro(trip);
  const { selected } = solve(trip);
  assert.equal(selected.mid, 'EUR');
  assert.deepEqual(selected.parts[0].steps.map(s => [s.from, s.to, s.input, s.output]), [
    ['USD', 'EUR', 100, 198],
    ['EUR', 'TRY', 198, 989.6]
  ]);
  assert.equal(selected.net, 969.6);
  assert.equal(selected.saving, 69.6);
  trip.via.find(v => v.code === 'EUR').active = false;
  assert.equal(solve(trip).selected.net, 960);
});

test('Частичный обмен может сочетать прямой обмен и промежуточную валюту', () => {
  const trip = example({ need: 180 });
  addEuro(trip);
  const { selected } = solve(trip);
  assert.deepEqual(selected.parts.map(p => [p.input, p.mid, p.net]), [[20, null, 180], [80, 'EUR', 771.68]]);
  assert.equal(selected.net, 951.68);
});

test('Условие наличных можно выполнить через промежуточную валюту', () => {
  const trip = example({ need: 950 });
  addEuro(trip);
  trip.points[0].cross.EUR = 5;
  const result = solve(trip);
  assert.equal(result.maxCash.net, 990);
  assert.equal(result.selected.net, 990);
  assert.equal(result.selected.mid, 'EUR');
  assert.ok(result.rows.filter(r => r.valid).every(r => r.parts[0].net >= trip.need));
});

test('Торг учитывает комиссии и минимальный шаг курса в восьмом знаке', () => {
  const trip = example();
  assert.equal(solve(trip).bargain(0).rate, 9.6);
  trip.points[0].fee = 5;
  const threshold = solve(trip).bargain(0);
  assert.equal(threshold.rate, 10.10526316);
  assert.equal(threshold.goal, 960);
  assert.equal(threshold.enough, false);
  trip.points[0].rate = threshold.rate;
  assert.equal(solve(trip).baseline.net, 960);
  assert.equal(solve(trip).bargain(0).enough, true);
  trip.points[0].rate = 10.10526315;
  assert.equal(solve(trip).baseline.net, 959.99);
});

test('Для лучшего обменника порог считается по второму предложению с учётом дороги', () => {
  const quote = solve(example()).bargain(2);
  assert.equal(quote.rate, 9.89795919);
  assert.equal(quote.goal, 950);
  assert.equal(quote.enough, true);
});

test('Малый бюджет исключает убыточную поездку и нулевую выдачу', () => {
  const small = solve({ ...preset('USD', 'TRY'), budget: 0.01 });
  assert.equal(small.top.net, 0.38);
  assert.ok(small.rows.filter(r => r.id === 2).every(r => !r.valid));
  const tiny = solve({ ...preset('VND', 'GBP'), budget: 1 });
  assert.equal(tiny.selected, undefined);
  assert.equal(tiny.bargain(0), null);
});

test('Крупная сумма не теряет единицы при пересчёте в донги', () => {
  const result = solve({ ...preset('USD', 'VND'), budget: 1_000_000_000 });
  assert.equal(result.top.net, 24_999_999_907_500);
  assert.equal(digits('VND'), 0);
});

test('Все пары из справочника строят маршруты без повторных валют и сохраняют бюджет', () => {
  for (const src of Object.keys(currencies)) {
    for (const dst of new Set(countries.map(country => country[1]))) {
      if (src === dst) continue;
      const budget = currencies[src][1] * 1000;
      const need = Number((currencies[dst][1] * 10).toFixed(digits(dst)));
      const trip = { ...preset(src, dst), budget, need };
      const result = solve(trip);
      assert.equal(new Set([src, dst, ...trip.via.map(m => m.code)]).size, 4);
      assert.ok(result.top?.valid, src + ' → ' + dst);
      assert.ok(result.rows.every(r => !r.valid || r.net <= result.top.net));
      for (const row of result.rows.filter(r => r.valid)) {
        const total = row.parts.reduce((sum, p) => sum + p.input, 0);
        assert.ok(Math.abs(total - budget) < 1e-7);
        assert.ok(row.parts[0].net >= need);
      }
    }
  }
});
