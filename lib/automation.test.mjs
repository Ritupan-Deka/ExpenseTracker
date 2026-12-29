import test from 'node:test';
import assert from 'node:assert/strict';
import { guessCategory } from './categories.js';
import { readMessages } from './messages.js';
import { nextDay, runRepeats } from './repeats.js';
import { dayOf, groupByDay, spentPerDay } from './summary.js';

const today = '2026-12-28';
const read = (text, history = []) => readMessages(text, today, history);
const brief = (text) => read(text).found.map((p) => [p.amount, p.description, p.day, p.isIncome, p.category]);

test('monthly repeats keep the day and fit short months', () => {
  const rent = { startDay: '2026-01-31', every: 'month' };
  assert.deepEqual([1, 2, 3].map((count) => nextDay({ ...rent, count })), ['2026-02-28', '2026-03-31', '2026-04-30']);
  assert.equal(nextDay({ startDay: '2026-12-28', every: 'week', count: 1 }), '2027-01-04');
});

test('due repeats are added once', () => {
  const data = { entries: [], repeats: [{ id: 'r', amount: 9000, description: 'Rent', category: 'Bills', isIncome: false, every: 'month', startDay: '2026-10-05', count: 1 }] };
  const once = runRepeats(data, today);
  assert.deepEqual(once.entries.map(dayOf), ['2026-11-05', '2026-12-05']);
  assert.equal(runRepeats(once, today), once);
});

test('categories come from history first, then known words', () => {
  assert.equal(guessCategory('Swiggy order', []), 'Food');
  assert.equal(guessCategory('Steak', []), 'Other');
  assert.equal(guessCategory('swiggy', [{ description: 'Swiggy', category: 'Fun', isIncome: false }]), 'Fun');
});

test('reads common bank message wordings', () => {
  assert.deepEqual(brief('Dear UPI user A/C X1234 debited by 250.0 on date 05Dec26 trf to SWIGGY Refno 634012345678. -SBI'), [[250, 'Swiggy', '2026-12-05', false, 'Food']]);
  assert.deepEqual(brief('Sent Rs.1,250.50\nFrom HDFC Bank A/C *1234\nTo UBER INDIA\nOn 06/12/26\nRef 634012345679'), [[1250.5, 'Uber India', '2026-12-06', false, 'Transport']]);
  assert.deepEqual(brief('ICICI Bank Acct XX123 debited for Rs 90.00 on 07-Dec-26; RAMU STORES credited. UPI:634012345680.'), [[90, 'Ramu Stores', '2026-12-07', false, 'Other']]);
  assert.deepEqual(brief('Rs.500 spent on your Card XX1234 at AMAZON on 2026-12-08. Avl limit Rs.40,000'), [[500, 'Amazon', '2026-12-08', false, 'Shopping']]);
  assert.deepEqual(brief('Rs 45,000.00 credited to your A/c XX1234 on 01-12-26 by ACME LTD. Avl Bal Rs 50,000'), [[45000, 'Acme Ltd', '2026-12-01', true, undefined]]);
});

test('skips codes, requests and failures', () => {
  const result = read('123456 is your OTP for Rs 500 to be paid at AMAZON\n\nRs 200 payment to ZOMATO failed, amount not debited\n\nHello there');
  assert.deepEqual([result.found.length, result.unread], [0, 3]);
});

test('the same message is not added twice', () => {
  const message = 'Rs 90 paid to RAMU on 07-12-26 Ref 634012345680';
  assert.equal(read(`${message}\n${message}`).repeated, 1);
  assert.equal(read(message, [{ ref: '634012345680' }]).found.length, 0);
});

test('one message per line works', () => {
  assert.equal(read('Rs 90 paid to RAMU on 07-12-26\nRs 40 paid to CHAI POINT on 07-12-26').found.length, 2);
});

test('keeps valid message when pasted next to an OTP line', () => {
  const result = read('123456 is your OTP for Rs 500\nRs 250 debited on 05-12-26 to SWIGGY');
  assert.equal(result.found.length, 1);
  assert.equal(result.unread, 1);
  assert.equal(result.found[0].amount, 250);
});

test('daily totals', () => {
  const entries = [10, 5].map((amount, i) => ({ id: i, amount, date: '2026-12-02T06:30:00.000Z', isIncome: false }));
  assert.equal(spentPerDay(entries, '2026-12')[1], 15);
  assert.equal(spentPerDay(entries, '2026-12').length, 31);
  assert.deepEqual(groupByDay(entries).map((g) => [g.day, g.spent, g.data.length]), [['2026-12-02', 15, 2]]);
});
