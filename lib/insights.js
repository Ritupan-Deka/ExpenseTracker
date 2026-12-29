import { categoryOf, dayOf, effectiveAmount, isRefund, isTransfer, kindOf, toDateInput, totals } from './summary.js';

const normalize = (text) => String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');

const daysBetween = (a, b) => {
  const ta = new Date(`${a}T12:00`).getTime();
  const tb = new Date(`${b}T12:00`).getTime();
  return Math.round(Math.abs(tb - ta) / 86400000);
};

/**
 * Detects merchants appearing >= 2 times on different days with regular intervals
 * that are not yet tracked in `repeats`.
 */
export const detectRecurringMerchants = (entries, repeats = []) => {
  const existing = new Set(repeats.map((r) => normalize(r.description)));
  const groups = new Map();

  for (const entry of entries) {
    if (isTransfer(entry) || isRefund(entry)) continue;
    const key = normalize(entry.description);
    if (!key || existing.has(key)) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  const suggestions = [];
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => dayOf(a).localeCompare(dayOf(b)));
    const uniqueDays = [...new Set(sorted.map(dayOf))];
    if (uniqueDays.length < 2) continue;

    const gaps = [];
    for (let i = 1; i < uniqueDays.length; i++) {
      gaps.push(daysBetween(uniqueDays[i - 1], uniqueDays[i]));
    }
    const avgGap = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;

    let every = null;
    if (avgGap >= 5 && avgGap <= 10) every = 'week';
    else if (avgGap >= 25 && avgGap <= 36) every = 'month';
    if (!every) continue;

    const latest = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    const latestAmt = effectiveAmount(latest);
    const prevAmt = effectiveAmount(previous);

    suggestions.push({
      description: latest.description,
      amount: latestAmt,
      previousAmount: prevAmt,
      category: categoryOf(latest),
      isIncome: !!latest.isIncome,
      every,
      count: uniqueDays.length,
      lastDay: uniqueDays[uniqueDays.length - 1],
      priceChange: prevAmt > 0 ? Math.round((latestAmt - prevAmt) * 100) / 100 : 0,
    });
  }

  return suggestions.sort((a, b) => b.count - a.count || b.amount - a.amount).slice(0, 5);
};

/**
 * Flags expense merchants whose most recent charge is higher than the previous charge.
 */
export const detectPriceHikes = (entries) => {
  const groups = new Map();
  for (const entry of entries) {
    if (kindOf(entry) !== 'expense') continue;
    const key = normalize(entry.description);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  const hikes = [];
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => dayOf(a).localeCompare(dayOf(b)) || (a.createdAt || 0) - (b.createdAt || 0));
    const latest = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    if (dayOf(latest) === dayOf(previous)) continue;

    const latestAmt = effectiveAmount(latest);
    const prevAmt = effectiveAmount(previous);
    const diff = latestAmt - prevAmt;
    if (diff > 0 && prevAmt > 0) {
      hikes.push({
        description: latest.description,
        category: categoryOf(latest),
        previousAmount: prevAmt,
        latestAmount: latestAmt,
        diff: Math.round(diff * 100) / 100,
        pct: Math.round((diff / prevAmt) * 100),
        day: dayOf(latest),
      });
    }
  }

  return hikes.sort((a, b) => b.diff - a.diff).slice(0, 3);
};

/**
 * Marks parsed bank SMS payments that resemble an existing entry on the same day
 * (same amount + matching description, even if bank ref differed).
 */
export const flagDuplicatePayments = (foundPayments, history = []) => {
  return foundPayments.map((payment) => {
    const descKey = normalize(payment.description);
    const isLikelyDuplicate = history.some((entry) => {
      if (dayOf(entry) !== payment.day) return false;
      if (Math.abs(entry.amount - payment.amount) > 0.01) return false;
      if (!!entry.isIncome !== !!payment.isIncome) return false;
      const entryKey = normalize(entry.description);
      return entryKey === descKey || entryKey.includes(descKey) || descKey.includes(entryKey);
    });
    return isLikelyDuplicate ? { ...payment, likelyDuplicate: true } : payment;
  });
};

/**
 * Generates a calm, no-guilt 7-day weekly money story comparing the last 7 days
 * against the 7 days before that.
 */
export const generateWeeklyStory = (entries, today) => {
  const end = new Date(`${today}T12:00`);
  const dayKeys = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    dayKeys.push(toDateInput(d));
  }
  const prevKeys = [];
  for (let i = 13; i >= 7; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    prevKeys.push(toDateInput(d));
  }

  const thisSet = new Set(dayKeys);
  const prevSet = new Set(prevKeys);

  const thisEntries = entries.filter((e) => thisSet.has(dayOf(e)));
  const prevEntries = entries.filter((e) => prevSet.has(dayOf(e)));

  const thisTotals = totals(thisEntries);
  const prevTotals = totals(prevEntries);

  const byDay = new Map(dayKeys.map((k) => [k, 0]));
  for (const e of thisEntries) {
    const k = dayOf(e);
    const kind = kindOf(e);
    if (kind === 'expense') byDay.set(k, (byDay.get(k) || 0) + effectiveAmount(e));
    else if (kind === 'refund') byDay.set(k, Math.max(0, (byDay.get(k) || 0) - e.amount));
  }

  let biggestDay = null;
  let noSpendDays = 0;
  for (const [day, spent] of byDay) {
    if (spent <= 0) noSpendDays += 1;
    else if (!biggestDay || spent > biggestDay.amount) biggestDay = { day, amount: spent };
  }

  const prevCat = Object.fromEntries(prevTotals.byCategory);
  let biggestDrop = null;
  for (const [category, prevAmount] of Object.entries(prevCat)) {
    const currAmount = thisTotals.byCategory.find(([c]) => c === category)?.[1] || 0;
    const drop = prevAmount - currAmount;
    if (drop > 0 && (!biggestDrop || drop > biggestDrop.drop)) {
      biggestDrop = {
        category,
        drop: Math.round(drop * 100) / 100,
        pct: Math.round((drop / prevAmount) * 100),
      };
    }
  }

  const delta = thisTotals.expenses - prevTotals.expenses;
  const deltaPct = prevTotals.expenses > 0 ? Math.round((delta / prevTotals.expenses) * 100) : null;

  return {
    spent: thisTotals.expenses,
    previousSpent: prevTotals.expenses,
    delta,
    deltaPct,
    noSpendDays,
    biggestDay,
    topCategory: thisTotals.byCategory[0] ? { name: thisTotals.byCategory[0][0], amount: thisTotals.byCategory[0][1] } : null,
    biggestDrop,
  };
};
