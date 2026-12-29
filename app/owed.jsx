import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { owedSummary } from '../lib/forecast';
import { updateData } from '../lib/storage';
import { dayLabel, formatMoney } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function OwedScreen() {
  const { theme } = useTheme();
  const { entries, loading, failed, reload } = useData();
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });
  const owed = owedSummary(entries);

  const settle = async (item) => {
    try {
      await updateData((data) => ({
        ...data,
        entries: data.entries.map((entry) => {
          if (entry.id !== item.entryId || !entry.split) return entry;
          const nextOwed = entry.split.owed.map((share, idx) =>
            idx === item.shareIndex ? { ...share, settled: true } : share
          );
          return { ...entry, split: { ...entry.split, owed: nextOwed } };
        }),
      }));
      await reload();
      setToast({ visible: true, message: `Marked ${item.name} as settled`, isError: false });
    } catch (error) {
      setToast({ visible: true, message: 'Could not update settlement', isError: true });
      console.error('Settle error:', error);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <Header title="Owed to you" back="chevron-back" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.summaryCard, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
          <Text style={[styles.summaryLabel, { color: theme.accent }]}>Total unsettled</Text>
          <Text style={[styles.summaryValue, { color: theme.text }]}>{formatMoney(owed.totalOwed)}</Text>
          <Text style={[styles.summaryHint, { color: theme.secondary }]}>
            Settling clears the IOU without inflating your income.
          </Text>
        </View>

        {failed && (
          <Text role="alert" style={[styles.empty, { color: theme.error }]}>
            Your saved entries could not be read.
          </Text>
        )}

        {owed.byPerson.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>By person</Text>
            {owed.byPerson.map(([name, amount]) => (
              <View key={name} style={[styles.personRow, { borderTopColor: theme.border }]}>
                <View style={[styles.avatar, { backgroundColor: theme.surfaceAlt }]}>
                  <Text style={[styles.avatarText, { color: theme.text }]}>
                    {name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={[styles.personName, { color: theme.text }]}>{name}</Text>
                <Text style={[styles.personAmount, { color: theme.accent }]}>{formatMoney(amount)}</Text>
              </View>
            ))}
          </View>
        )}

        {owed.items.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Unsettled splits</Text>
            {owed.items.map((item) => (
              <View
                key={`${item.entryId}-${item.shareIndex}`}
                style={[styles.itemRow, { borderTopColor: theme.border }]}
              >
                <View style={styles.itemDetails}>
                  <Text numberOfLines={1} style={[styles.itemTitle, { color: theme.text }]}>
                    {item.name} · {item.description}
                  </Text>
                  <Text style={[styles.itemSub, { color: theme.secondary }]}>
                    {dayLabel(item.day)} · {formatMoney(item.amount)}
                  </Text>
                </View>
                <TouchableOpacity
                  role="button"
                  style={[styles.settleBtn, { backgroundColor: theme.accent }]}
                  onPress={() => settle(item)}
                >
                  <Ionicons name="checkmark" size={16} color={theme.onAccent} />
                  <Text style={[styles.settleText, { color: theme.onAccent }]}>Settled</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {!loading && !failed && owed.items.length === 0 && (
          <Text style={[styles.empty, { color: theme.secondary }]}>
            All squared up! Split any expense on the Add screen to track who owes you.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -1,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  summaryHint: {
    fontSize: 13,
    marginTop: 4,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  personName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  personAmount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  itemDetails: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemSub: {
    fontSize: 13,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  settleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 18,
  },
  settleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  empty: {
    fontSize: 15,
    lineHeight: 22,
    paddingHorizontal: 4,
  },
});
