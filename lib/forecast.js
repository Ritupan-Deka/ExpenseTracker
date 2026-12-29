import { nextDay } from './repeats.js';
import { dayOf, daysInMonth, effectiveAmount, kindOf, toDateInput, totals } from './summary.js';

/**
 * Compute upcoming repeating expense bills still remaining in the given month.
 */
export const upcomingBillsInMonth = (repeats, month, today) => {
  let total = 0;
  const items = [];
  for (const repeat of repeats) {
    if (repeat.isIncome || repeat.kind === 'transfer') continue;
    let count = repeat.count;
    for (let i = 0; i < 6; i++) {
      const day = nextDay({ ...repeat, count });
      if (day.slice(0, 7) > month) break;
      if (day > today && day.startsWith(month)) {
        total += repeat.amount;
        items.push({ ...repeat, day });
      }
      count += 1;
    }
  }
  return { total, items: items.sort((a, b) => a.day.localeCompare(b.day)) };
};

/**
 * Calculate forward-looking Safe to Spend Today and burn-rate forecast.
 */
export const computeSafeToSpend = ({ entries, repeats = [], budget = 0, today }) => {
  const month = today.slice(0, 7);
  const dayNumber = Number(today.slice(8));
  const totalDays = daysInMonth(month);
  const daysLeft = Math.max(1, totalDays - dayNumber + 1);

  const monthEntries = entries.filter((entry) => dayOf(entry).startsWith(month));
  const monthTotals = totals(monthEntries);
  const spent = monthTotals.expenses;
  const { total: committed, items: upcomingBills } = upcomingBillsInMonth(repeats, month, today);

  const avgPerDay = dayNumber > 0 ? spent / dayNumber : 0;
  const projectedMonthEnd = Math.round(spent + committed + avgPerDay * Math.max(0, totalDays - dayNumber));

  if (!budget || budget <= 0) {
    return {
      status: 'no-budget',
      spent,
      committed,
      remaining: 0,
      dailySafe: 0,
      daysLeft,
      projectedMonthEnd,
      upcomingBills,
      budget: 0,
    };
  }

  const remaining = budget - spent - committed;
  const dailySafe = Math.max(0, Math.floor(remaining / daysLeft));
  let status = 'on-track';
  if (remaining < 0) status = 'over';
  else if (remaining < budget * 0.2 || dailySafe < avgPerDay * 0.7) status = 'tight';

  return {
    status,
    spent,
    committed,
    remaining,
    dailySafe,
    daysLeft,
    projectedMonthEnd,
    upcomingBills,
    budget,
  };
};

/**
 * Aggregate unsettled split IOUs owed to the user across all entries.
 */
export const owedSummary = (entries) => {
  let totalOwed = 0;
  const byPerson = new Map();
  const items = [];

  for (const entry of entries) {
    if (!entry.split || !Array.isArray(entry.split.owed)) continue;
    for (let i = 0; i < entry.split.owed.length; i++) {
      const share = entry.split.owed[i];
      if (share.settled) continue;
      totalOwed += share.amount;
      const key = share.name.trim() || 'Friend';
      byPerson.set(key, (byPerson.get(key) || 0) + share.amount);
      items.push({
        entryId: entry.id,
        shareIndex: i,
        description: entry.description,
        day: dayOf(entry),
        name: key,
        amount: share.amount,
      });
    }
  }

  return {
    totalOwed: Math.round(totalOwed * 100) / 100,
    byPerson: [...byPerson.entries()].sort((a, b) => b[1] - a[1]),
    items: items.sort((a, b) => b.day.localeCompare(a.day)),
  };
};

/**
 * Detect potential refund/reversal pairs: an expense and an income of the exact
 * same amount within 14 days where neither is already marked transfer/refund.
 */
export const detectRefundPairs = (entries) => {
  const expenses = entries.filter((e) => kindOf(e) === 'expense' && !e.linkedId);
  const incomes = entries.filter((e) => kindOf(e) === 'income' && !e.linkedId);
  const pairs = [];
  const usedIncome = new Set();

  for (const expense of expenses) {
    const expTime = new Date(`${dayOf(expense)}T12:00`).getTime();
    const match = incomes.find((inc) => {
      if (usedIncome.has(inc.id)) return false;
      if (Math.abs(inc.amount - expense.amount) > 0.01) return false;
      const incTime = new Date(`${dayOf(inc)}T12:00`).getTime();
      const diffDays = (incTime - expTime) / 86400000;
      return diffDays >= 0 && diffDays <= 14;
    });
    if (match) {
      usedIncome.add(match.id);
      pairs.push({ expense, income: match, amount: expense.amount });
    }
  }
  return pairs;
};

/**
 * Count consecutive days ending at `today` with zero true spend.
 */
export const noSpendStreak = (entries, today) => {
  const spendDays = new Set();
  for (const entry of entries) {
    if (kindOf(entry) === 'expense' && effectiveAmount(entry) > 0) {
      spendDays.add(dayOf(entry));
    }
  }
  let streak = 0;
  const cursor = new Date(`${today}T12:00`);
  for (let i = 0; i < 365; i++) {
    const day = toDateInput(cursor);
    if (spendDays.has(day)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};
