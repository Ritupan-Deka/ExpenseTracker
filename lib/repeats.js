import { toDateInput } from './summary.js';

export const nextDay = ({ startDay, every, count }) => {
  const [year, month, day] = startDay.split('-').map(Number);
  if (every === 'week') return toDateInput(new Date(year, month - 1, day + 7 * count, 12));
  const lastDay = new Date(year, month + count, 0).getDate();
  return toDateInput(new Date(year, month - 1 + count, Math.min(day, lastDay), 12));
};

export const runRepeats = (data, today) => {
  const added = [];
  const repeats = data.repeats.map((repeat) => {
    let { count } = repeat;
    for (let day = nextDay(repeat); day <= today; day = nextDay({ ...repeat, count })) {
      added.push({
        id: `${repeat.id}-${day}`,
        amount: repeat.amount,
        description: repeat.description,
        category: repeat.category,
        isIncome: repeat.isIncome,
        date: new Date(`${day}T12:00`).toISOString(),
        createdAt: Date.now(),
        auto: true,
      });
      count += 1;
    }
    return { ...repeat, count };
  });
  return added.length ? { entries: [...data.entries, ...added], repeats } : data;
};
