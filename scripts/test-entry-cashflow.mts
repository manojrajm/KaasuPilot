import assert from 'node:assert/strict';
import { parseEntryPaise } from '../src/domain/money/paise.ts';
import { cashFlowScale } from '../src/domain/budget/cashFlowScale.ts';

for (const [input, expected] of [
  ['1', 100], ['12', 1200], ['120', 12000], ['120.', 12000],
  ['120.0', 12000], ['120.09', 12009], ['.05', 5], ['12,50', 1250],
  ['1,23,456.78', 12345678], ['1,222.99', 122299], ['0', 0],
] as const) assert.equal(parseEntryPaise(input), expected, input);
for (const input of ['', '.', '1.234', '1..2', '12abc', '-12', '9999999999999999']) {
  assert.equal(parseEntryPaise(input), null, input);
}

for (const series of [[0], [1], [0, 1800000, 122299], [-1, 0], [-500, 2000], [-1, 1800000], [-123456]]) {
  const { ticks, y } = cashFlowScale(series, 164);
  assert.equal(new Set(ticks).size, 3);
  assert.ok(ticks.includes(0));
  assert.ok(ticks.every(Number.isInteger));
  assert.ok(y(ticks[1]) >= 20 && y(ticks[1]) <= 144);
  for (const value of series) assert.ok(y(value) >= 0 && y(value) <= 164);
  if (series.every(value => value >= 0)) assert.equal(y(0), 164);
}
console.log('Amount entry and cash flow scale tests passed.');
