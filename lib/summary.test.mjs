import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEntries, parseAmount, shiftMonth, sortEntries, toCsv, toDateInput, totals, usualEntries } from './summary.js';

const entries = [
  { id: 'a', amount: 100, description: 'Old "bus", pass', date: '2026-11-05T06:30:00.000Z', isIncome: false, category: 'Transport', createdAt: 9 },
  { id: 'b', amount: 40.5, description: 'Lunch', date: '2026-12-10T06:30:00.000Z', isIncome: false, createdAt: 2 },
  { id: 'c', amount: 500, description: 'Salary', date: '2026-12-10T06:30:00.000Z', isIncome: true, createdAt: 3 },
];

test('amounts', () => {
  for (const [text, value] of [['250', 250], ['99.50', 99.5], ['1,000', 1000], ['1,00,000', 100000]]) {
    assert.equal(parseAmount(text), value);
  }
  for (const text of ['', '0', '-5', '12abc', '12,50', '1.234', '1e5']) assert.equal(parseAmount(text), null);
});

test('sorts by entry date, then newest added', () => {
  assert.deepEqual(sortEntries(entries).map((e) => e.id), ['c', 'b', 'a']);
});

test('totals and old entries without a category', () => {
  assert.deepEqual(totals(entries), { income: 500, expenses: 140.5, byCategory: [['Transport', 100], ['Other', 40.5]] });
});

test('filters', () => {
  const ids = (filter) => filterEntries(entries, { month: '', type: 'All', search: '', ...filter }).map((e) => e.id);
  assert.deepEqual(ids({}), ['a', 'b', 'c']);
  assert.deepEqual(ids({ month: '2026-12' }), ['b', 'c']);
  assert.deepEqual(ids({ type: 'Expense' }), ['a', 'b']);
  assert.deepEqual(ids({ search: 'TRANS' }), ['a']);
});

test('months and dates', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(toDateInput(new Date('nonsense')), '');
});

test('usual entries: most used first, latest amount, filtered while typing', () => {
  const chai = (id, amount, day) => ({ id, amount, description: day === 2 ? 'chai' : 'Chai', date: `2026-12-0${day}T06:30:00.000Z`, isIncome: false });
  const all = [...entries, chai('d', 10, 2), chai('e', 15, 3)];
  const ids = (isIncome, text) => usualEntries(all, isIncome, text).map((e) => e.id);
  assert.deepEqual(ids(false, ''), ['e', 'b', 'a']);
  assert.deepEqual(ids(false, 'lun'), ['b']);
  assert.deepEqual(ids(false, 'Chai'), ['e', 'b', 'a']);
  assert.deepEqual(ids(true, ''), ['c']);
});

test('csv escapes quotes', () => {
  assert.equal(toCsv(entries).split('\r\n')[1], '"2026-11-05","Expense","Transport","Old ""bus"", pass","100.00","100.00"');
});
