export const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Fun', 'Other'];

export const categoryOf = (entry) => entry.category || 'Other';

export const kindOf = (entry) => {
  if (entry.kind) return entry.kind;
  return entry.isIncome ? 'income' : 'expense';
};

export const isTransfer = (entry) => kindOf(entry) === 'transfer';
export const isRefund = (entry) => kindOf(entry) === 'refund';
export const isSplit = (entry) => Boolean(entry.split && Array.isArray(entry.split.owed) && entry.split.owed.length > 0);

// True spend amount: ignores transfers, uses user's share for split bills.
export const effectiveAmount = (entry) => {
  const kind = kindOf(entry);
  if (kind === 'transfer') return 0;
  if (kind === 'expense' && entry.split && typeof entry.split.myShare === 'number') {
    return entry.split.myShare;
  }
  return entry.amount;
};

export const toDateInput = (date) =>
  isNaN(date) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dayOf = (entry) => toDateInput(new Date(entry.date || entry.createdAt || NaN));

export const shiftMonth = (month, by) => {
  const [year, index] = month.split('-').map(Number);
  return toDateInput(new Date(year, index - 1 + by, 1, 12)).slice(0, 7);
};

export const parseAmount = (text) => {
  const value = text.trim();
  if (!/^(\d+|\d{1,3}(,\d{2,3})*,\d{3})(\.\d{1,2})?$/.test(value)) return null;
  const amount = Number(value.replace(/,/g, ''));
  return amount > 0 ? amount : null;
};

export const CURRENCIES = [
  { code: 'INR', locale: 'en-IN', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', locale: 'en-US', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', locale: 'de-DE', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', locale: 'en-GB', symbol: '£', label: 'GBP (£)' },
  { code: 'JPY', locale: 'ja-JP', symbol: '¥', label: 'JPY (¥)' },
  { code: 'AED', locale: 'en-AE', symbol: 'AED', label: 'AED' },
];

let activeCurrencyCode = 'INR';

export const getCurrencyMeta = (code = activeCurrencyCode) =>
  CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];

export const setActiveCurrency = (code) => {
  activeCurrencyCode = getCurrencyMeta(code).code;
};

export const getActiveCurrency = () => activeCurrencyCode;

export const formatMoney = (amount, code) => {
  const meta = getCurrencyMeta(code);
  const isZeroDecimal = meta.code === 'JPY';
  return amount.toLocaleString(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: isZeroDecimal || Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  });
};

export const monthName = (month, style = 'long') =>
  new Date(`${month}-01T12:00`).toLocaleDateString('en-IN', { month: style });

export const dayLabel = (day) => {
  const now = new Date();
  if (day === toDateInput(now)) return 'Today';
  if (day === toDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12))) return 'Yesterday';
  const date = new Date(`${day}T12:00`);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
};

export const daysInMonth = (month) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(year, index, 0).getDate();
};

export const spentPerDay = (entries, month) => {
  const days = Array(daysInMonth(month)).fill(0);
  for (const entry of entries) {
    const day = dayOf(entry);
    if (!day.startsWith(month)) continue;
    const index = Number(day.slice(8)) - 1;
    const kind = kindOf(entry);
    if (kind === 'expense') days[index] += effectiveAmount(entry);
    else if (kind === 'refund') days[index] = Math.max(0, days[index] - entry.amount);
  }
  return days;
};

export const groupByDay = (entries) => {
  const groups = new Map();
  for (const entry of sortEntries(entries)) {
    const day = dayOf(entry);
    if (!groups.has(day)) groups.set(day, { day, spent: 0, data: [] });
    const group = groups.get(day);
    group.data.push(entry);
    const kind = kindOf(entry);
    if (kind === 'expense') group.spent += effectiveAmount(entry);
    else if (kind === 'refund') group.spent = Math.max(0, group.spent - entry.amount);
  }
  return [...groups.values()];
};

export const sortEntries = (entries) =>
  [...entries].sort((a, b) =>
    dayOf(b).localeCompare(dayOf(a)) || (b.createdAt || 0) - (a.createdAt || 0));

export const totals = (entries) => {
  const result = { income: 0, expenses: 0, byCategory: [] };
  const categories = {};
  for (const entry of entries) {
    const kind = kindOf(entry);
    if (kind === 'transfer') continue;
    if (kind === 'income') {
      result.income += entry.amount;
    } else if (kind === 'refund') {
      result.expenses -= entry.amount;
      const cat = categoryOf(entry);
      categories[cat] = (categories[cat] || 0) - entry.amount;
    } else {
      const amount = effectiveAmount(entry);
      result.expenses += amount;
      const cat = categoryOf(entry);
      categories[cat] = (categories[cat] || 0) + amount;
    }
  }
  result.expenses = Math.max(0, result.expenses);
  result.byCategory = Object.entries(categories)
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1]);
  return result;
};

export const filterEntries = (entries, { month, type, search }) => {
  const words = search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (month && !dayOf(entry).startsWith(month)) return false;
    const kind = kindOf(entry);
    if (type === 'Expense' && kind !== 'expense') return false;
    if (type === 'Income' && kind !== 'income') return false;
    if (type === 'Splits' && !isSplit(entry)) return false;
    if (type === 'Transfers' && kind !== 'transfer' && kind !== 'refund') return false;
    if (!words) return true;
    return `${entry.description} ${entry.isIncome ? 'Income' : categoryOf(entry)} ${kind}`.toLowerCase().includes(words);
  });
};

export const toCsv = (entries) =>
  [
    ['Date', 'Type', 'Category', 'Description', 'Amount', 'My Share'],
    ...entries.map((entry) => [
      dayOf(entry),
      kindOf(entry).charAt(0).toUpperCase() + kindOf(entry).slice(1),
      entry.isIncome ? '' : categoryOf(entry),
      entry.description,
      entry.amount.toFixed(2),
      effectiveAmount(entry).toFixed(2),
    ]),
  ]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

export const usualEntries = (entries, isIncome, text) => {
  const groups = new Map();
  for (const entry of sortEntries(entries)) {
    if (isTransfer(entry) || isRefund(entry)) continue;
    if (entry.isIncome !== isIncome) continue;
    const key = entry.description.trim().toLowerCase();
    if (groups.has(key)) groups.get(key).count += 1;
    else groups.set(key, { entry, count: 1 });
  }
  const typed = text.trim().toLowerCase();
  return [...groups]
    .filter(([key]) => groups.has(typed) || key.includes(typed))
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([, group]) => group.entry);
};
