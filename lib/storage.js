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

const readObject = async (key) => {
  const stored = await AsyncStorage.getItem(key);
  if (!stored || stored === 'undefined') return {};
  const obj = JSON.parse(stored);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  return obj;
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
  const [budgetRaw, categoryBudgets] = await Promise.all([
    AsyncStorage.getItem('budget'),
    readObject('categoryBudgets'),
  ]);
  return { ...data, budget: Number(budgetRaw) || 0, categoryBudgets };
};

export const saveBudget = (budget) => AsyncStorage.setItem('budget', String(budget));

export const saveCategoryBudgets = (categoryBudgets) =>
  AsyncStorage.setItem('categoryBudgets', JSON.stringify(categoryBudgets));

export const restoreBackup = async (backup) => {
  const pairs = [
    ['entries', JSON.stringify(backup.entries)],
    ['repeats', JSON.stringify(backup.repeats)],
    ['budget', String(Number(backup.budget) || 0)],
    ['categoryBudgets', JSON.stringify(backup.categoryBudgets || {})],
  ];
  await AsyncStorage.multiSet(pairs);
};
