export const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Fun', 'Other'];

export const categoryOf = (entry) => entry.category || 'Other';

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

export const formatMoney = (amount) =>
  amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });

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
    if (!entry.isIncome && day.startsWith(month)) days[Number(day.slice(8)) - 1] += entry.amount;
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
    if (!entry.isIncome) group.spent += entry.amount;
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
    if (entry.isIncome) {
      result.income += entry.amount;
    } else {
      result.expenses += entry.amount;
      categories[categoryOf(entry)] = (categories[categoryOf(entry)] || 0) + entry.amount;
    }
  }
  result.byCategory = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  return result;
};

export const filterEntries = (entries, { month, type, search }) => {
  const words = search.trim().toLowerCase();
  return entries.filter((entry) =>
    (!month || dayOf(entry).startsWith(month)) &&
    (type === 'All' || entry.isIncome === (type === 'Income')) &&
    (!words || `${entry.description} ${entry.isIncome ? 'Income' : categoryOf(entry)}`.toLowerCase().includes(words)));
};

export const toCsv = (entries) =>
  [
    ['Date', 'Type', 'Category', 'Description', 'Amount'],
    ...entries.map((entry) => [
      dayOf(entry),
      entry.isIncome ? 'Income' : 'Expense',
      entry.isIncome ? '' : categoryOf(entry),
      entry.description,
      entry.amount.toFixed(2),
    ]),
  ]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

export const usualEntries = (entries, isIncome, text) => {
  const groups = new Map();
  for (const entry of sortEntries(entries)) {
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
