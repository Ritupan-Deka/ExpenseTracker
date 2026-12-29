import 'react-native-get-random-values';
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import Bars from '../../components/Bars';
import EntryRow, { CategoryIcon } from '../../components/EntryRow';
import Header from '../../components/Header';
import QuickLogBar from '../../components/QuickLogBar';
import SafeToSpendCard from '../../components/SafeToSpendCard';
import SuccessToast from '../../components/SuccessToast';
import { computeSafeToSpend, detectRefundPairs, owedSummary } from '../../lib/forecast';
import { detectPriceHikes, detectRecurringMerchants } from '../../lib/insights';
import { nextDay } from '../../lib/repeats';
import { updateData } from '../../lib/storage';
import {
  categoryOf,
  dayLabel,
  dayOf,
  daysInMonth,
  formatMoney,
  monthName,
  sortEntries,
  spentPerDay,
  toDateInput,
  totals,
  usualEntries,
} from '../../lib/summary';
import { useTheme } from '../../lib/themeContext';
import { useData } from '../../lib/useData';

export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, repeats, budget, loading, failed, reload } = useData();
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  const today = toDateInput(new Date());
  const month = today.slice(0, 7);
  const dayNumber = Number(today.slice(8));

  const forecast = computeSafeToSpend({ entries, repeats, budget, today });
  const overall = totals(entries);
  const recent = sortEntries(entries).slice(0, 5);
  const quickItems = usualEntries(entries, false, '');
  const owed = owedSummary(entries);
  const refundPairs = detectRefundPairs(entries);
  const recurringSuggestions = detectRecurringMerchants(entries, repeats);
  const priceHikes = detectPriceHikes(entries);
  const upcoming = repeats
    .map((repeat) => ({ ...repeat, day: nextDay(repeat) }))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, 3);

  const handleAddSuggestedRepeat = async (suggestion) => {
    try {
      await updateData((data) => ({
        ...data,
        repeats: [
          ...data.repeats,
          {
            id: uuidv4(),
            amount: suggestion.amount,
            description: suggestion.description,
            category: suggestion.category,
            isIncome: suggestion.isIncome,
            every: suggestion.every,
            startDay: suggestion.lastDay,
            count: 1,
          },
        ],
      }));
      await reload();
      setToast({
        visible: true,
        message: `Added ${suggestion.description} (every ${suggestion.every})`,
        isError: false,
      });
    } catch (error) {
      setToast({ visible: true, message: 'Could not create repeating rule', isError: true });
      console.error('Add repeat error:', error);
    }
  };

  const handleQuickAdd = async (item) => {
    try {
      await updateData((data) => ({
        ...data,
        entries: [
          ...data.entries,
          {
            id: uuidv4(),
            amount: item.amount,
            description: item.description,
            category: categoryOf(item),
            isIncome: false,
            kind: 'expense',
            date: new Date().toISOString(),
            createdAt: Date.now(),
          },
        ],
      }));
      await reload();
      setToast({ visible: true, message: `Added ${item.description} (${formatMoney(item.amount)})`, isError: false });
    } catch (error) {
      setToast({ visible: true, message: 'Could not add entry', isError: true });
      console.error('Quick add error:', error);
    }
  };

  const handleLinkRefundPair = async (pair) => {
    try {
      await updateData((data) => ({
        ...data,
        entries: data.entries.map((e) => {
          if (e.id === pair.income.id) {
            return {
              ...e,
              kind: 'refund',
              linkedId: pair.expense.id,
              category: categoryOf(pair.expense),
            };
          }
          if (e.id === pair.expense.id) {
            return { ...e, linkedId: pair.income.id };
          }
          return e;
        }),
      }));
      await reload();
      setToast({ visible: true, message: `Paired ${formatMoney(pair.amount)} refund`, isError: false });
    } catch (error) {
      setToast({ visible: true, message: 'Failed to pair refund', isError: true });
      console.error('Pair refund error:', error);
    }
  };

  const balance = overall.income - overall.expenses;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <Header
        title="ExpenseTracker"
        right={
          <TouchableOpacity
            role="button"
            aria-label="Paste bank messages"
            style={styles.headerAction}
            onPress={() => router.push('/messages')}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={22} color={theme.headerText} />
          </TouchableOpacity>
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.heroBackdrop, { backgroundColor: theme.header }]} />
        <SafeToSpendCard
          forecast={forecast}
          monthLabel={monthName(month)}
          onSetBudget={() => router.navigate('/more')}
        />

        {failed && (
          <Text role="alert" style={[styles.failed, { color: theme.error }]}>
            Your saved entries could not be read. Nothing has been changed.
          </Text>
        )}

        <QuickLogBar items={quickItems} onQuickAdd={handleQuickAdd} />

        {/* Smart nudges: only appear when actionable */}
        {owed.totalOwed > 0 && (
          <TouchableOpacity
            role="link"
            style={[styles.nudge, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
            onPress={() => router.push('/owed')}
          >
            <Ionicons name="people" size={20} color={theme.accent} />
            <View style={styles.nudgeBody}>
              <Text style={[styles.nudgeTitle, { color: theme.text }]}>
                {formatMoney(owed.totalOwed)} owed to you
              </Text>
              <Text style={[styles.nudgeSub, { color: theme.secondary }]}>
                From {owed.byPerson.length} {owed.byPerson.length === 1 ? 'person' : 'people'} · tap to settle
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.accent} />
          </TouchableOpacity>
        )}

        {refundPairs.length > 0 && (
          <TouchableOpacity
            role="button"
            style={[styles.nudge, { backgroundColor: theme.highlightSoft, borderColor: theme.highlight }]}
            onPress={() => handleLinkRefundPair(refundPairs[0])}
          >
            <Ionicons name="return-up-back" size={20} color={theme.highlight} />
            <View style={styles.nudgeBody}>
              <Text style={[styles.nudgeTitle, { color: theme.text }]}>
                Possible refund: {formatMoney(refundPairs[0].amount)}
              </Text>
              <Text style={[styles.nudgeSub, { color: theme.secondary }]}>
                {refundPairs[0].expense.description} ↔ {refundPairs[0].income.description} · tap to pair
              </Text>
            </View>
            <Ionicons name="link" size={18} color={theme.highlight} />
          </TouchableOpacity>
        )}

        {recurringSuggestions.length > 0 && (
          <TouchableOpacity
            role="button"
            style={[styles.nudge, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => handleAddSuggestedRepeat(recurringSuggestions[0])}
          >
            <Ionicons name="repeat" size={20} color={theme.accent} />
            <View style={styles.nudgeBody}>
              <Text style={[styles.nudgeTitle, { color: theme.text }]}>
                {recurringSuggestions[0].description} looks {recurringSuggestions[0].every}ly
              </Text>
              <Text style={[styles.nudgeSub, { color: theme.secondary }]}>
                Seen {recurringSuggestions[0].count} times ({formatMoney(recurringSuggestions[0].amount)}) · tap to track
              </Text>
            </View>
            <Ionicons name="add-circle" size={20} color={theme.accent} />
          </TouchableOpacity>
        )}

        {priceHikes.length > 0 && (
          <TouchableOpacity
            role="link"
            style={[styles.nudge, { backgroundColor: theme.errorSoft, borderColor: theme.error }]}
            onPress={() => router.navigate({ pathname: '/activity', params: { search: priceHikes[0].description } })}
          >
            <Ionicons name="trending-up" size={20} color={theme.error} />
            <View style={styles.nudgeBody}>
              <Text style={[styles.nudgeTitle, { color: theme.text }]}>
                Price creep: {priceHikes[0].description} (+{priceHikes[0].pct}%)
              </Text>
              <Text style={[styles.nudgeSub, { color: theme.secondary }]}>
                {formatMoney(priceHikes[0].previousAmount)} → {formatMoney(priceHikes[0].latestAmount)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.error} />
          </TouchableOpacity>
        )}

        {/* Daily pulse + balance card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardLabel, { color: theme.secondary }]}>Net balance</Text>
              <Text style={[styles.balanceValue, { color: balance < 0 ? theme.error : theme.text }]}>
                {formatMoney(balance)}
              </Text>
            </View>
            <Text style={[styles.axisText, { color: theme.secondary }]}>{monthName(month, 'short')} 1–{daysInMonth(month)}</Text>
          </View>
          <Bars
            values={spentPerDay(entries, month)}
            active={dayNumber - 1}
            height={56}
            gap={3}
            color={theme.barMuted}
            activeColor={theme.accent}
            label={`Spending for each day of ${monthName(month)}`}
          />
        </View>

        {upcoming.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Coming up</Text>
              <TouchableOpacity role="button" onPress={() => router.push('/repeating')}>
                <Text style={[styles.linkText, { color: theme.accent }]}>Manage</Text>
              </TouchableOpacity>
            </View>
            {upcoming.map((repeat) => (
              <View key={repeat.id} style={styles.upcomingRow}>
                <CategoryIcon entry={repeat} />
                <View style={styles.upcomingDetails}>
                  <Text numberOfLines={1} style={[styles.upcomingName, { color: theme.text }]}>{repeat.description}</Text>
                  <Text style={[styles.upcomingDay, { color: theme.secondary }]}>Adds on {dayLabel(repeat.day)}</Text>
                </View>
                <Text style={[styles.upcomingAmount, { color: theme.secondary }]}>{formatMoney(repeat.amount)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.card, styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.sectionHeader, styles.listHeader]}>
            <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Recent</Text>
            {recent.length > 0 && (
              <TouchableOpacity role="button" onPress={() => router.navigate('/activity')}>
                <Text style={[styles.linkText, { color: theme.accent }]}>See all</Text>
              </TouchableOpacity>
            )}
          </View>
          {recent.map((entry) => (
            <EntryRow key={entry.id} entry={entry} note={dayLabel(dayOf(entry))} />
          ))}

          {!loading && !failed && recent.length === 0 && (
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: theme.secondary }]}>
                Nothing here yet. Paste your bank SMS messages to auto-fill entries, or tap + to add one.
              </Text>
              <TouchableOpacity
                role="button"
                style={[styles.emptyBtn, { backgroundColor: theme.accent }]}
                onPress={() => router.push('/messages')}
              >
                <Text style={[styles.emptyBtnText, { color: theme.onAccent }]}>Paste bank messages</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerAction: {
    width: 44,
    height: 44,
    marginRight: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: 36,
  },
  heroBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  failed: {
    marginHorizontal: 16,
    marginTop: 12,
    fontSize: 14,
  },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  nudgeBody: {
    flex: 1,
  },
  nudgeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  nudgeSub: {
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  listCard: {
    paddingHorizontal: 0,
    paddingBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  balanceValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  axisText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  listHeader: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
  },
  upcomingDetails: {
    flex: 1,
  },
  upcomingName: {
    fontSize: 15,
    fontWeight: '600',
  },
  upcomingDay: {
    fontSize: 12,
    marginTop: 2,
  },
  upcomingAmount: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  empty: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 14,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
  },
  emptyBtn: {
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
