import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryColor } from '../constants/Theme';
import { useTheme } from '../lib/themeContext';
import { categoryOf, effectiveAmount, formatMoney, isRefund, isSplit, isTransfer, kindOf } from '../lib/summary';

const ICONS = {
  Food: 'restaurant',
  Transport: 'car',
  Shopping: 'bag-handle',
  Bills: 'receipt',
  Health: 'medkit',
  Fun: 'film',
  Other: 'pricetag',
};

export function CategoryIcon({ entry }) {
  const { theme } = useTheme();
  const kind = kindOf(entry);
  let key = categoryOf(entry);
  let icon = ICONS[key] || ICONS.Other;
  if (kind === 'income') {
    key = 'Income';
    icon = 'arrow-down';
  } else if (kind === 'transfer') {
    key = 'Transfer';
    icon = 'swap-horizontal';
  } else if (kind === 'refund') {
    key = 'Refund';
    icon = 'return-up-back';
  }
  const palette = getCategoryColor(key, theme.isDark);
  return (
    <View style={[styles.icon, { backgroundColor: palette.bg }]}>
      <Ionicons name={icon} size={19} color={palette.fg} />
    </View>
  );
}

export default function EntryRow({ entry, note }) {
  const router = useRouter();
  const { theme } = useTheme();
  const kind = kindOf(entry);
  const split = isSplit(entry);
  const displayAmount = split ? effectiveAmount(entry) : entry.amount;
  const transfer = isTransfer(entry);
  const refund = isRefund(entry);

  let amountColor = theme.text;
  let prefix = '';
  if (kind === 'income' || refund) {
    amountColor = theme.success;
    prefix = '+';
  } else if (transfer) {
    amountColor = theme.secondary;
  }

  let badge = '';
  if (split) badge = `Your share of ${formatMoney(entry.amount)}`;
  else if (transfer) badge = 'Transfer';
  else if (refund) badge = 'Refund';

  const subtitle = note || (kind === 'income' ? 'Income' : transfer ? 'Transfer' : refund ? 'Refund' : categoryOf(entry));

  return (
    <TouchableOpacity
      role="link"
      style={styles.row}
      onPress={() => router.push(`/${entry.id}`)}
      accessibilityLabel={`${kind}: ${entry.description}, ${formatMoney(displayAmount)}`}
    >
      <CategoryIcon entry={entry} />
      <View style={styles.details}>
        <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
          {entry.description}
        </Text>
        <Text numberOfLines={1} style={[styles.note, { color: theme.secondary }]}>
          {subtitle}
          {entry.auto ? ' · Auto' : ''}
          {badge ? ` · ${badge}` : ''}
        </Text>
      </View>
      <View style={styles.amountCol}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {prefix}{formatMoney(displayAmount)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: 16,
    gap: 12,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    marginTop: 2,
    fontSize: 13,
  },
  amountCol: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
