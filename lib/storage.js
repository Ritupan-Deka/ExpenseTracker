import AsyncStorage from '@react-native-async-storage/async-storage';
import { runRepeats } from './repeats';
import { toDateInput } from './summary';

const readList = async (key) => {
  const stored = await AsyncStorage.getItem(key);
  if (!stored || stored === 'undefined') return [];
  const list = JSON.parse(stored);
  if (!Array.isArray(list)) throw new Error('Invalid data format');
  return list;
};

let queue = Promise.resolve();

export const updateData = (change) => {
  const result = queue.then(async () => {
    const current = { entries: await readList('entries'), repeats: await readList('repeats') };
    const next = change(current);
    if (next !== current) {
      await AsyncStorage.multiSet([
        ['entries', JSON.stringify(next.entries)],
        ['repeats', JSON.stringify(next.repeats)],
      ]);
    }
    return next;
  });
  queue = result.catch(() => {});
  return result;
};

export const loadData = async () => {
  const data = await updateData((current) => runRepeats(current, toDateInput(new Date())));
  return { ...data, budget: Number(await AsyncStorage.getItem('budget')) || 0 };
};

export const saveBudget = (budget) => AsyncStorage.setItem('budget', String(budget));
