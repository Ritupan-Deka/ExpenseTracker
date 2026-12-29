import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSafeToSpend, detectRefundPairs, noSpendStreak, owedSummary } from './forecast.js';
import { effectiveAmount, filterEntries, totals } from './summary.js';

const today = '2026-12-20';

test('True Spend ignores transfers, subtracts refunds, and uses myShare on splits', () => {
  const entries = [
    {
      id: '1',
      amount: 2400,
      description: 'Group dinner',
      category: 'Food',
      isIncome: false,
      date: '2026-12-10T12:00:00.000Z',
      split: { total: 2400, myShare: 600, owed: [{ name: 'Ami', amount: 900, settled: false }, { name: 'Raj', amount: 900, settled: false }] },
    },
    { id: '2', amount: 5000, description: 'Self transfer', isIncome: false, kind: 'transfer', date: '2026-12-11T12:00:00.000Z' },
    { id: '3', amount: 5000, description: 'Self transfer in', isIncome: true, kind: 'transfer', date: '2026-12-11T12:00:00.000Z' },
    { id: '4', amount: 1000, description: 'Shoes', category: 'Shopping', isIncome: false, date: '2026-12-12T12:00:00.000Z' },
    { id: '5', amount: 400, description: 'Partial refund', category: 'Shopping', isIncome: true, kind: 'refund', date: '2026-12-13T12:00:00.000Z' },
    { id: '6', amount: 30000, description: 'Salary', isIncome: true, date: '2026-12-01T12:00:00.000Z' },
  ];

  assert.equal(effectiveAmount(entries[0]), 600);
  assert.equal(effectiveAmount(entries[1]), 0);
  const result = totals(entries);
  assert.equal(result.income, 30000);
  assert.equal(result.expenses, 1200);
  assert.deepEqual(result.byCategory, [['Food', 600], ['Shopping', 600]]);

  assert.deepEqual(filterEntries(entries, { month: '', type: 'Splits', search: '' }).map((e) => e.id), ['1']);
  assert.deepEqual(filterEntries(entries, { month: '', type: 'Transfers', search: '' }).map((e) => e.id), ['2', '3', '5']);
});

test('Safe to Spend accounts for committed upcoming repeating bills', () => {
  const entries = [
    { id: 'a', amount: 6000, description: 'Food', category: 'Food', isIncome: false, date: '2026-12-05T12:00:00.000Z' },
  ];
  const repeats = [
    { id: 'r1', amount: 10000, description: 'Rent', category: 'Bills', isIncome: false, every: 'month', startDay: '2026-10-25', count: 2 },
  ];
  const result = computeSafeToSpend({ entries, repeats, budget: 28000, today });
  assert.equal(result.spent, 6000);
  assert.equal(result.committed, 10000);
  assert.equal(result.remaining, 12000);
  assert.equal(result.daysLeft, 12);
  assert.equal(result.dailySafe, 1000);
  assert.equal(result.status, 'on-track');
});

test('owedSummary aggregates unsettled IOUs only', () => {
  const entries = [
    {
      id: 's1',
      amount: 1200,
      description: 'Cab',
      date: '2026-12-10T12:00:00.000Z',
      split: { total: 1200, myShare: 400, owed: [{ name: 'Ami', amount: 400, settled: false }, { name: 'Dev', amount: 400, settled: true }] },
    },
    {
      id: 's2',
      amount: 600,
      description: 'Coffee',
      date: '2026-12-12T12:00:00.000Z',
      split: { total: 600, myShare: 300, owed: [{ name: 'Ami', amount: 300, settled: false }] },
    },
  ];
  const owed = owedSummary(entries);
  assert.equal(owed.totalOwed, 700);
  assert.deepEqual(owed.byPerson, [['Ami', 700]]);
  assert.equal(owed.items.length, 2);
});

test('detectRefundPairs matches same-amount debit and credit within 14 days', () => {
  const entries = [
    { id: 'e1', amount: 799, description: 'Amazon', isIncome: false, date: '2026-12-01T12:00:00.000Z' },
    { id: 'i1', amount: 799, description: 'Amazon Refund', isIncome: true, date: '2026-12-04T12:00:00.000Z' },
    { id: 'e2', amount: 500, description: 'Lunch', isIncome: false, date: '2026-12-01T12:00:00.000Z' },
  ];
  const pairs = detectRefundPairs(entries);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].expense.id, 'e1');
  assert.equal(pairs[0].income.id, 'i1');
});

test('noSpendStreak counts consecutive days without expenses', () => {
  const entries = [
    { id: 'e1', amount: 120, description: 'Chai', isIncome: false, date: '2026-12-17T12:00:00.000Z' },
    { id: 't1', amount: 5000, description: 'Transfer', isIncome: false, kind: 'transfer', date: '2026-12-19T12:00:00.000Z' },
  ];
  assert.equal(noSpendStreak(entries, today), 3);
});
