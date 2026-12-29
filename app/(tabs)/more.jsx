import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Budget from '../../components/Budget';
import Chips from '../../components/Chips';
import Header from '../../components/Header';
import SuccessToast from '../../components/SuccessToast';
import { exportCsv } from '../../lib/exportCsv';
import { owedSummary } from '../../lib/forecast';
import { saveBudget } from '../../lib/storage';
import { CURRENCIES, dayOf, formatMoney, getCurrencyMeta, sortEntries, toDateInput, totals } from '../../lib/summary';
import { useTheme } from '../../lib/themeContext';
import { useData } from '../../lib/useData';

function Item({ icon, title, note, onPress, last }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      role="button"
      style={[styles.item, !last && { borderBottomWidth: 1, borderBottomColor: theme.border }]}
      onPress={onPress}
    >
      <View style={[styles.itemIcon, { backgroundColor: theme.accentSoft }]}>
        <Ionicons name={icon} size={20} color={theme.accent} />
      </View>
      <View style={styles.itemDetails}>
        <Text style={[styles.itemTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.itemNote, { color: theme.secondary }]}>{note}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.secondary} />
    </TouchableOpacity>
  );
}

const THEME_LABELS = { system: 'System', light: 'Light', dark: 'Dark' };

export default function MoreScreen() {
  const router = useRouter();
  const { theme, mode, setMode, currency, setCurrency } = useTheme();
  const { entries, repeats, budget, failed, reload } = useData();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const month = toDateInput(new Date()).slice(0, 7);
  const spent = totals(entries.filter((entry) => dayOf(entry).startsWith(month))).expenses;
  const owed = owedSummary(entries);

  const showError = (message, error) => {
    setToastMessage(message);
    setToastVisible(true);
    if (error) console.error(message, error);
  };

  const onSaveBudget = async (amount) => {
    try {
      await saveBudget(amount);
      await reload();
    } catch (error) {
      showError('Failed to save budget', error);
    }
  };

  const onExport = async () => {
    if (failed || !entries.length) {
      showError(failed ? 'Your saved entries could not be read' : 'No entries to export yet');
      return;
    }
    try {
      await exportCsv(sortEntries(entries));
    } catch (error) {
      showError('Failed to export', error);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast visible={toastVisible} message={toastMessage} isError onHide={() => setToastVisible(false)} />
      <Header title="More" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Monthly budget</Text>
          <Budget budget={budget} spent={spent} onSave={onSaveBudget} onError={showError} />
        </View>

        <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Item
            icon="people-outline"
            title="Owed to you"
            note={owed.totalOwed > 0 ? `${formatMoney(owed.totalOwed)} unsettled from splits` : 'Track split bills without inflating spend'}
            onPress={() => router.push('/owed')}
          />
          <Item
            icon="pie-chart-outline"
            title="Category caps"
            note="Optional monthly soft limits per category"
            onPress={() => router.push('/category-budgets')}
          />
          <Item
            icon="chatbubble-ellipses-outline"
            title="Paste bank messages"
            note="Parse UPI & bank SMS locally on device"
            onPress={() => router.push('/messages')}
          />
          <Item
            icon="repeat"
            title="Repeating entries"
            note={repeats.length ? `${repeats.length} active ${repeats.length === 1 ? 'rule' : 'rules'}` : 'Rent, salary, and recurring bills'}
            onPress={() => router.push('/repeating')}
          />
          <Item
            icon="shield-checkmark-outline"
            title="Backup & restore"
            note="Export or restore a full JSON backup"
            onPress={() => router.push('/backup')}
          />
          <Item
            icon="download-outline"
            title="Export as CSV"
            note="Includes total amount and your true share"
            onPress={onExport}
            last
          />
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Appearance</Text>
          <Chips
            label="Theme"
            options={['System', 'Light', 'Dark']}
            value={THEME_LABELS[mode]}
            onChange={(choice) => setMode(choice.toLowerCase())}
          />
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text, marginTop: 4 }]}>Currency</Text>
          <Chips
            label="Currency"
            options={CURRENCIES.map((c) => c.label)}
            value={getCurrencyMeta(currency).label}
            onChange={(label) => {
              const found = CURRENCIES.find((c) => c.label === label);
              if (found) setCurrency(found.code);
            }}
          />
        </View>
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
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  group: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingHorizontal: 16,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemDetails: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemNote: {
    marginTop: 2,
    fontSize: 13,
  },
});
