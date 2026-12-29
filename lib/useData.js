import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { loadData } from './storage';

export const useData = () => {
  const [data, setData] = useState({ entries: [], repeats: [], budget: 0, categoryBudgets: {} });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await loadData());
      setFailed(false);
    } catch (error) {
      setFailed(true);
      console.error('Load data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    reload();
  }, [reload]));

  return { ...data, loading, failed, reload };
};
