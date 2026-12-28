import { Platform, Share } from 'react-native';
import { toCsv } from './summary';

export const exportCsv = async (entries) => {
  const csv = toCsv(entries);
  if (Platform.OS !== 'web') {
    await Share.share({ title: 'expenses.csv', message: csv });
    return;
  }
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'expenses.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
