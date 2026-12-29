import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPriceHikes,
  detectRecurringMerchants,
  flagDuplicatePayments,
  generateWeeklyStory,
} from './insights.js';

test('detectRecurringMerchants finds monthly and weekly repeats not yet tracked', () => {
  const entries = [
    { id: '1', description: 'Netflix', amount: 499, category: 'Fun', isIncome: false, date: '2026-10-05T12:00:00.000Z' },
    { id: '2', description: 'Netflix', amount: 649, category: 'Fun', isIncome: false, date: '2026-11-05T12:00:00.000Z' },
    { id: '3', description: 'Netflix', amount: 649, category: 'Fun', isIncome: false, date: '2026-12-05T12:00:00.000Z' },
    { id: '4', description: 'Gym', amount: 1500, category: 'Health', isIncome: false, date: '2026-11-01T12:00:00.000Z' },
    { id: '5', description: 'Gym', amount: 1500, category: 'Health', isIncome: false, date: '2026-12-01T12:00:00.000Z' },
  ];
  const repeats = [{ id: 'r1', description: 'Gym', amount: 1500, every: 'month', startDay: '2026-11-01', count: 2 }];

  const result = detectRecurringMerchants(entries, repeats);
  assert.equal(result.length, 1);
  assert.equal(result[0].description, 'Netflix');
  assert.equal(result[0].every, 'month');
  assert.equal(result[0].count, 3);
});

test('detectPriceHikes reports merchants whose latest charge increased', () => {
  const entries = [
    { id: '1', description: 'Netflix', amount: 499, category: 'Fun', isIncome: false, date: '2026-11-05T12:00:00.000Z' },
    { id: '2', description: 'Netflix', amount: 649, category: 'Fun', isIncome: false, date: '2026-12-05T12:00:00.000Z' },
    { id: '3', description: 'Rent', amount: 10000, category: 'Bills', isIncome: false, date: '2026-11-01T12:00:00.000Z' },
    { id: '4', description: 'Rent', amount: 10000, category: 'Bills', isIncome: false, date: '2026-12-01T12:00:00.000Z' },
  ];

  const hikes = detectPriceHikes(entries);
  assert.equal(hikes.length, 1);
  assert.equal(hikes[0].description, 'Netflix');
  assert.equal(hikes[0].diff, 150);
  assert.equal(hikes[0].pct, 30);
});

test('flagDuplicatePayments marks same-day same-amount matching entries', () => {
  const history = [
    { id: 'h1', description: 'Swiggy India', amount: 250, isIncome: false, date: '2026-12-20T12:00:00.000Z' },
  ];
  const found = [
    { description: 'Swiggy', amount: 250, isIncome: false, day: '2026-12-20', ref: 'new-ref' },
    { description: 'Zomato', amount: 300, isIncome: false, day: '2026-12-20', ref: 'other-ref' },
  ];

  const flagged = flagDuplicatePayments(found, history);
  assert.equal(flagged[0].likelyDuplicate, true);
  assert.equal(flagged[1].likelyDuplicate, undefined);
});

test('generateWeeklyStory computes delta, no-spend days, biggest day, and biggest drop', () => {
  const entries = [
    { id: 'p1', description: 'Dinner', amount: 1000, category: 'Food', isIncome: false, date: '2026-12-18T12:00:00.000Z' },
    { id: 't1', description: 'Lunch', amount: 400, category: 'Food', isIncome: false, date: '2026-12-27T12:00:00.000Z' },
    { id: 't2', description: 'Auto', amount: 100, category: 'Transport', isIncome: false, date: '2026-12-28T12:00:00.000Z' },
  ];

  const story = generateWeeklyStory(entries, '2026-12-29');
  assert.equal(story.spent, 500);
  assert.equal(story.previousSpent, 1000);
  assert.equal(story.delta, -500);
  assert.equal(story.deltaPct, -50);
  assert.equal(story.noSpendDays, 5);
  assert.deepEqual(story.biggestDay, { day: '2026-12-27', amount: 400 });
  assert.deepEqual(story.biggestDrop, { category: 'Food', drop: 600, pct: 60 });
});
