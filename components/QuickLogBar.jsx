import React from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryColor } from '../constants/Theme';
import { useTheme } from '../lib/themeContext';
import { categoryOf, formatMoney } from '../lib/summary';

/**
 * 1-tap Habit Bar: lets users log their most frequent expenses instantly
 * without opening the form.
 */
export default function QuickLogBar({ items, onQuickAdd }) {
  const { theme } = useTheme();
  if (!items || items.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={[styles.heading, { color: theme.secondary }]}>Quick add</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {items.map((item) => {
          const palette = getCategoryColor(categoryOf(item), theme.isDark);
          return (
            <TouchableOpacity
              key={`${item.description}-${item.amount}`}
              role="button"
              aria-label={`Quick add ${item.description} for ${formatMoney(item.amount)}`}
              style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => onQuickAdd(item)}
            >
              <View style={[styles.dot, { backgroundColor: palette.bg }]}>
                <Ionicons name="add" size={14} color={palette.fg} />
              </View>
              <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                {item.description}
              </Text>
              <Text style={[styles.amount, { color: theme.secondary }]}>
                {formatMoney(item.amount)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
  },
  heading: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  row: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 12,
    minHeight: 42,
    borderRadius: 21,
    borderWidth: 1,
    maxWidth: 210,
  },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  amount: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
