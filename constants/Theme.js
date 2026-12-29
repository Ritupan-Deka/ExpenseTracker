export const LIGHT_THEME = {
  isDark: false,
  background: '#F7F7F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEEEA',
  header: '#111318',
  onHeader: '#A3AAB8',
  headerText: '#FFFFFF',
  text: '#111318',
  secondary: '#667085',
  accent: '#0F766E',
  accentSoft: '#E6F4F1',
  onAccent: '#FFFFFF',
  highlight: '#D97706',
  highlightSoft: '#FEF3C7',
  success: '#047857',
  successSoft: '#E3F5EE',
  error: '#E11D48',
  errorSoft: '#FDE8EE',
  border: '#E5E4DE',
  tabBar: '#FFFFFF',
  barMuted: '#D6D9DF',
  overlay: 'rgba(17, 19, 24, 0.45)',
};

export const DARK_THEME = {
  isDark: true,
  background: '#0E1014',
  surface: '#171A21',
  surfaceAlt: '#21252F',
  header: '#0E1014',
  onHeader: '#94A3B8',
  headerText: '#F8FAFC',
  text: '#F3F4F6',
  secondary: '#9CA3AF',
  accent: '#2DD4BF',
  accentSoft: '#132B29',
  onAccent: '#0B1211',
  highlight: '#FBBF24',
  highlightSoft: '#2E2311',
  success: '#34D399',
  successSoft: '#112921',
  error: '#FB7185',
  errorSoft: '#33151C',
  border: '#262B36',
  tabBar: '#13161C',
  barMuted: '#2C3240',
  overlay: 'rgba(0, 0, 0, 0.65)',
};

export const CATEGORY_COLORS = {
  Food: { light: '#C2410C', lightBg: '#FFEDD5', dark: '#FB923C', darkBg: '#311D12' },
  Transport: { light: '#0369A1', lightBg: '#E0F2FE', dark: '#38BDF8', darkBg: '#102634' },
  Shopping: { light: '#7E22CE', lightBg: '#F3E8FF', dark: '#C084FC', darkBg: '#261736' },
  Bills: { light: '#B45309', lightBg: '#FEF3C7', dark: '#FBBF24', darkBg: '#2E2311' },
  Health: { light: '#BE123C', lightBg: '#FFE4E6', dark: '#FB7185', darkBg: '#33151C' },
  Fun: { light: '#0F766E', lightBg: '#CCFBF1', dark: '#2DD4BF', darkBg: '#122B28' },
  Other: { light: '#475569', lightBg: '#E2E8F0', dark: '#94A3B8', darkBg: '#1E242E' },
  Transfer: { light: '#4338CA', lightBg: '#E0E7FF', dark: '#818CF8', darkBg: '#1A1C35' },
  Refund: { light: '#047857', lightBg: '#D1FAE5', dark: '#34D399', darkBg: '#112921' },
  Income: { light: '#047857', lightBg: '#D1FAE5', dark: '#34D399', darkBg: '#112921' },
};

export const getCategoryColor = (name, isDark) => {
  const token = CATEGORY_COLORS[name] || CATEGORY_COLORS.Other;
  return {
    fg: isDark ? token.dark : token.light,
    bg: isDark ? token.darkBg : token.lightBg,
  };
};
