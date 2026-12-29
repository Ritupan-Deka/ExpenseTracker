import { Platform, Share } from 'react-native';

export const buildBackupJson = ({ entries = [], repeats = [], budget = 0, categoryBudgets = {} }) =>
  JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      budget: Number(budget) || 0,
      categoryBudgets: categoryBudgets || {},
      entries,
      repeats,
    },
    null,
    2
  );

export const parseBackupJson = (raw) => {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup must be a JSON object.');
  }
  if (!Array.isArray(parsed.entries)) {
    throw new Error('Backup is missing an "entries" list.');
  }
  if (parsed.repeats !== undefined && !Array.isArray(parsed.repeats)) {
    throw new Error('Backup "repeats" field must be a list.');
  }
  const categoryBudgets =
    parsed.categoryBudgets && typeof parsed.categoryBudgets === 'object' && !Array.isArray(parsed.categoryBudgets)
      ? parsed.categoryBudgets
      : {};
  return {
    entries: parsed.entries,
    repeats: parsed.repeats || [],
    budget: Number(parsed.budget) || 0,
    categoryBudgets,
  };
};

export const exportBackupJson = async (data) => {
  const json = buildBackupJson(data);
  if (Platform.OS !== 'web') {
    await Share.share({ title: 'expensetracker-backup.json', message: json });
    return;
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'expensetracker-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
