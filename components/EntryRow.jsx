import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/Colors';
import { categoryOf, formatMoney } from '../lib/summary';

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
  return (
    <View style={[styles.icon, entry.isIncome && styles.iconIncome]}>
      <Ionicons
        name={entry.isIncome ? 'arrow-down' : ICONS[categoryOf(entry)] || ICONS.Other}
        size={20}
        color={entry.isIncome ? Colors.success : Colors.accent}
      />
    </View>
  );
}

export default function EntryRow({ entry, note }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      role="link"
      style={styles.row}
      onPress={() => router.push(`/${entry.id}`)}
      accessibilityLabel={`${entry.isIncome ? 'Income' : 'Expense'}: ${entry.description}, ${formatMoney(entry.amount)}`}
    >
      <CategoryIcon entry={entry} />
      <View style={styles.details}>
        <Text numberOfLines={1} style={styles.name}>{entry.description}</Text>
        <Text style={styles.note}>
          {note || (entry.isIncome ? 'Income' : categoryOf(entry))}{entry.auto ? ', added automatically' : ''}
        </Text>
      </View>
      <Text style={[styles.amount, entry.isIncome && styles.income]}>
        {entry.isIncome ? '+' : ''}{formatMoney(entry.amount)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: 20,
    gap: 14,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  iconIncome: {
    backgroundColor: '#E3F3EA',
  },
  details: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  note: {
    marginTop: 2,
    fontSize: 13,
    color: Colors.secondary,
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: Colors.text,
  },
  income: {
    color: Colors.success,
  },
});
