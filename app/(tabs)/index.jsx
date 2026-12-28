import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../../constants/Colors';
import CommonStyles from '../../constants/CommonStyles';
import Bars from '../../components/Bars';
import EntryRow, { CategoryIcon } from '../../components/EntryRow';
import Header from '../../components/Header';
import { nextDay } from '../../lib/repeats';
import { dayLabel, dayOf, daysInMonth, formatMoney, monthName, sortEntries, spentPerDay, toDateInput, totals } from '../../lib/summary';
import { useData } from '../../lib/useData';

export default function HomeScreen() {
  const router = useRouter();
  const { entries, repeats, budget, loading, failed } = useData();
  const today = toDateInput(new Date());
  const month = today.slice(0, 7);
  const dayNumber = Number(today.slice(8));

  const thisMonth = totals(entries.filter((entry) => dayOf(entry).startsWith(month)));
  const overall = totals(entries);
  const left = budget - thisMonth.expenses;
  const daysLeft = daysInMonth(month) - dayNumber + 1;
  const recent = sortEntries(entries).slice(0, 5);
  const upcoming = repeats
    .map((repeat) => ({ ...repeat, day: nextDay(repeat) }))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, 3);

  let budgetText = 'Set a monthly budget';
  if (budget && left >= 0) {
    budgetText = `${formatMoney(Math.floor(left / daysLeft))} a day for ${daysLeft === 1 ? 'today' : `the next ${daysLeft} days`}`;
  } else if (budget) {
    budgetText = `${formatMoney(-left)} over your ${formatMoney(budget)} budget`;
  }

  return (
    <View style={styles.screen}>
      <Header title="Expense Tracker" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.month}>
          <Text style={styles.monthLabel}>Spent in {monthName(month)}</Text>
          <Text style={styles.spent}>{formatMoney(thisMonth.expenses)}</Text>
          <Bars
            values={spentPerDay(entries, month)}
            active={dayNumber - 1}
            height={72}
            gap={3}
            color="#6F70C4"
            activeColor={Colors.highlight}
            label={`Spending for each day of ${monthName(month)}`}
          />
          <View style={styles.axis}>
            <Text style={styles.axisText}>1</Text>
            <Text style={styles.axisText}>{daysInMonth(month)}</Text>
          </View>
          <TouchableOpacity role="button" style={styles.budget} onPress={() => router.navigate('/more')}>
            <Text style={styles.budgetText}>{budgetText}</Text>
          </TouchableOpacity>
        </View>

        {failed && <Text role="alert" style={styles.failed}>Your saved entries could not be read. Nothing has been changed.</Text>}

        <View style={styles.balance}>
          <Text style={styles.balanceLabel}>Balance</Text>
          <Text style={[styles.balanceAmount, overall.income < overall.expenses && styles.negative]}>
            {formatMoney(overall.income - overall.expenses)}
          </Text>
        </View>

        {upcoming.length > 0 && (
          <>
            <View style={styles.sectionRow}>
              <Text role="heading" style={CommonStyles.section}>Coming up</Text>
              <TouchableOpacity role="button" style={styles.link} onPress={() => router.push('/repeating')}>
                <Text style={CommonStyles.linkText}>Manage</Text>
              </TouchableOpacity>
            </View>
            {upcoming.map((repeat) => (
              <View key={repeat.id} style={styles.upcoming}>
                <CategoryIcon entry={repeat} />
                <View style={styles.upcomingDetails}>
                  <Text numberOfLines={1} style={styles.upcomingName}>{repeat.description}</Text>
                  <Text style={styles.upcomingDay}>Adds itself on {dayLabel(repeat.day)}</Text>
                </View>
                <Text style={styles.upcomingAmount}>{formatMoney(repeat.amount)}</Text>
              </View>
            ))}
          </>
        )}

        <View style={styles.sectionRow}>
          <Text role="heading" style={CommonStyles.section}>Recent</Text>
          {recent.length > 0 && (
            <TouchableOpacity role="button" style={styles.link} onPress={() => router.navigate('/activity')}>
              <Text style={CommonStyles.linkText}>See all</Text>
            </TouchableOpacity>
          )}
        </View>
        {recent.map((entry) => <EntryRow key={entry.id} entry={entry} note={dayLabel(dayOf(entry))} />)}

        {!loading && !failed && recent.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nothing here yet. Paste your bank messages and the app will fill this in, or tap + to add one yourself.</Text>
            <TouchableOpacity role="button" style={CommonStyles.button} onPress={() => router.push('/messages')}>
              <Text style={CommonStyles.buttonText}>Paste bank messages</Text>
            </TouchableOpacity>
          </View>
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
    paddingBottom: 40,
  },
  month: {
    backgroundColor: Colors.header,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  monthLabel: {
    fontSize: 15,
    color: Colors.onHeader,
  },
  spent: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: 12,
    color: Colors.background,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  axisText: {
    fontSize: 12,
    color: Colors.onHeader,
  },
  budget: {
    minHeight: 48,
    justifyContent: 'center',
  },
  budgetText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.highlight,
  },
  failed: {
    margin: 20,
    fontSize: 15,
    color: Colors.error,
  },
  balance: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  balanceLabel: {
    fontSize: 16,
    color: Colors.secondary,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  negative: {
    color: Colors.error,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
    marginTop: 16,
    paddingHorizontal: 20,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  upcoming: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 20,
  },
  upcomingDetails: {
    flex: 1,
  },
  upcomingName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  upcomingDay: {
    marginTop: 2,
    fontSize: 13,
    color: Colors.secondary,
  },
  upcomingAmount: {
    fontSize: 16,
    color: Colors.secondary,
  },
  empty: {
    paddingHorizontal: 20,
    gap: 16,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 23,
    color: Colors.secondary,
  },
});
