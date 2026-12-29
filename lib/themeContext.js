import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_THEME, LIGHT_THEME } from '../constants/Theme';
import { getCurrencyMeta, setActiveCurrency } from './summary';

const THEME_KEY = 'themeMode';
const CURRENCY_KEY = 'currencyCode';

const ThemeContext = createContext({
  theme: LIGHT_THEME,
  mode: 'system',
  setMode: () => {},
  currency: 'INR',
  currencySymbol: '₹',
  setCurrency: () => {},
});

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState('system');
  const [currency, setCurrencyState] = useState('INR');

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(THEME_KEY),
      AsyncStorage.getItem(CURRENCY_KEY),
    ])
      .then(([savedMode, savedCurrency]) => {
        if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'system') {
          setModeState(savedMode);
        }
        if (savedCurrency) {
          const meta = getCurrencyMeta(savedCurrency);
          setActiveCurrency(meta.code);
          setCurrencyState(meta.code);
        }
      })
      .catch(() => {});
  }, []);

  const setMode = (next) => {
    setModeState(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
  };

  const setCurrency = (code) => {
    const meta = getCurrencyMeta(code);
    setActiveCurrency(meta.code);
    setCurrencyState(meta.code);
    AsyncStorage.setItem(CURRENCY_KEY, meta.code).catch(() => {});
  };

  const value = useMemo(() => {
    const useDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
    return {
      theme: useDark ? DARK_THEME : LIGHT_THEME,
      mode,
      setMode,
      currency,
      currencySymbol: getCurrencyMeta(currency).symbol,
      setCurrency,
    };
  }, [mode, systemScheme, currency]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
