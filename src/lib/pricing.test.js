import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrice, jeepsRequired, startingPrice } from './pricing.js';
import { convertFromLKR, formatMoney } from './currency.js';

const calc = (safariId, jeepId, adults, children = 0, infants = 0) =>
  calculatePrice({ safariId, jeepId, adults, children, infants });

test('single jeep pricing (1–6 seated guests) matches the new jeep-only tariff', () => {
  assert.equal(calc('morning', 'hilux', 1).totalLKR, 17000);
  assert.equal(calc('morning', 'hilux', 6).totalLKR, 17000);
  assert.equal(calc('morning', 'cruiser', 4).totalLKR, 25000);

  assert.equal(calc('evening', 'hilux', 2).totalLKR, 17000);
  assert.equal(calc('evening', 'cruiser', 4, 2).totalLKR, 25000);

  assert.equal(calc('fullday', 'hilux', 1).totalLKR, 37000);
  assert.equal(calc('fullday', 'hilux', 4, 2).totalLKR, 37000);
  assert.equal(calc('fullday', 'cruiser', 6).totalLKR, 55000);

  assert.equal(startingPrice('morning'), 17000);
  assert.equal(startingPrice('evening'), 17000);
  assert.equal(startingPrice('fullday'), 37000);
});

test('jeep capacity calculation: 6 seats per jeep for Adults + Children 6–11', () => {
  assert.equal(jeepsRequired(1), 1);
  assert.equal(jeepsRequired(6), 1);
  assert.equal(jeepsRequired(7), 2);
  assert.equal(jeepsRequired(12), 2);
  assert.equal(jeepsRequired(13), 3);
  assert.equal(jeepsRequired(18), 3);
  assert.equal(jeepsRequired(19), 4);
});

test('children aged 1–5 are free and do NOT count toward jeep seats', () => {
  // 6 adults + 3 children (1–5) => still 6 seated guests => 1 jeep!
  const res1 = calc('morning', 'hilux', 6, 0, 3);
  assert.equal(res1.seatedGuests, 6);
  assert.equal(res1.totalPeople, 9);
  assert.equal(res1.jeeps, 1);
  assert.equal(res1.totalLKR, 17000);

  // 4 adults + 2 children (6–11) + 2 children (1–5) => 6 seated guests => 1 jeep!
  const res2 = calc('evening', 'cruiser', 4, 2, 2);
  assert.equal(res2.seatedGuests, 6);
  assert.equal(res2.jeeps, 1);
  assert.equal(res2.totalLKR, 25000);

  // 4 adults + 3 children (6–11) + 2 children (1–5) => 7 seated guests => 2 jeeps!
  const res3 = calc('morning', 'hilux', 4, 3, 2);
  assert.equal(res3.seatedGuests, 7);
  assert.equal(res3.jeeps, 2);
  assert.equal(res3.totalLKR, 34000);
});

test('7 seated guests on Morning Safari with Toyota Hilux adds a second jeep (LKR 34,000)', () => {
  const res = calc('morning', 'hilux', 7);
  assert.equal(res.jeeps, 2);
  assert.equal(res.totalLKR, 34000);
  assert.equal(res.jeepBreakdown.length, 2);
  assert.equal(res.jeepBreakdown[0].label, 'First Toyota Hilux (6 guests)');
  assert.equal(res.jeepBreakdown[0].priceLKR, 17000);
  assert.equal(res.jeepBreakdown[1].label, 'Second Toyota Hilux (1 additional guest)');
  assert.equal(res.jeepBreakdown[1].priceLKR, 17000);
});

test('automatic multi-jeep pricing applies across all safari types and both jeep categories', () => {
  assert.equal(calc('evening', 'hilux', 8, 4).totalLKR, 2 * 17000);
  assert.equal(calc('evening', 'cruiser', 5, 2).totalLKR, 2 * 25000);
  assert.equal(calc('morning', 'cruiser', 10, 3).totalLKR, 3 * 25000);
  assert.equal(calc('fullday', 'hilux', 7).totalLKR, 2 * 37000);
  assert.equal(calc('fullday', 'cruiser', 13).totalLKR, 3 * 55000);
  assert.equal(calc('fullday', 'cruiser', 19).totalLKR, 4 * 55000);
});

test('invalid counts are normalised (minimum one adult)', () => {
  assert.equal(calc('morning', 'hilux', 0, -2, -1).adults, 1);
  assert.equal(calc('morning', 'hilux', -5, -1, -1).totalLKR, 17000);
});

test('currency conversion', () => {
  assert.equal(convertFromLKR(45000, 'LKR'), 45000);
  assert.equal(convertFromLKR(45000, 'USD'), 150);
  assert.equal(convertFromLKR(45000, 'JPY'), 22500);
  assert.equal(formatMoney(45000, 'USD'), 'USD 150.00');
  assert.equal(formatMoney(34000, 'LKR'), 'LKR 34,000');
});
