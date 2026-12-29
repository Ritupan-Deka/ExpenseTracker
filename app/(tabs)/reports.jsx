import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../../constants/Colors';
import CommonStyles from '../../constants/CommonStyles';
import Bars from '../../components/Bars';
import { CategoryIcon } from '../../components/EntryRow';
import Header from '../../components/Header';
import MonthSwitch from '../../components/MonthSwitch';
import { dayOf, formatMoney, monthName, shiftMonth, toDateInput, totals } from '../../lib/summary';
import { useData } from '../../lib/useData';

export default function ReportsScreen() {
  const router = useRouter();
  const { entries, loading, failed } = useData();
  const thisMonth = toDateInput(new Date()).slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  const totalsFor = (name) => totals(entries.filter((entry) => dayOf(entry).startsWith(name)));
  const current = totalsFor(month);
  const previousMonth = shiftMonth(month, -1);
  const previous = totalsFor(previousMonth);
  const difference = current.expenses - previous.expenses;
  const lastShown = month > shiftMonth(thisMonth, -6) ? thisMonth : month;
  const months = [5, 4, 3, 2, 1, 0].map((back) => shiftMonth(lastShown, -back));
  const spent = months.map((name) => totalsFor(name).expenses);
  const saved = current.income - current.expenses;

  return (
    <View style={styles.screen}>
      <Header title="Reports">
        <MonthSwitch month={month} onChange={setMonth} />
      </Header>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {failed && <Text role="alert" style={styles.failed}>Your saved entries could not be read. Nothing has been changed.</Text>}
        <View style={styles.line}>
          <Text style={styles.lineLabel}>Spent</Text>
          <Text style={styles.lineAmount}>{formatMoney(current.expenses)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.lineLabel}>Income</Text>
          <Text style={[styles.lineAmount, styles.income]}>{formatMoney(current.income)}</Text>
        </View>
        <View style={[styles.line, styles.lineTotal]}>
          <Text style={styles.lineLabel}>{saved < 0 ? 'Overspent' : 'Left over'}</Text>
          <Text style={[styles.lineAmount, saved < 0 && styles.negative]}>{formatMoney(Math.abs(saved))}</Text>
        </View>
        {previous.expenses > 0 && difference !== 0 && (
          <Text style={styles.compare}>
            {formatMoney(Math.abs(difference))} {difference > 0 ? 'more' : 'less'} than {month === thisMonth ? 'all of ' : ''}{monthName(previousMonth)}
          </Text>
        )}

        <Text role="heading" style={[CommonStyles.section, styles.section]}>Six months</Text>
        <Bars
          values={spent}
          active={months.indexOf(month)}
          height={120}
          gap={14}
          color="#B9BAE3"
          activeColor={Colors.accent}
          labels={months.map((name, index) => ({
            short: monthName(name, 'short'),
            full: `${monthName(name)}, ${formatMoney(spent[index])} spent`,
          }))}
          onPress={(index) => setMonth(months[index])}
        />

        <Text role="heading" style={[CommonStyles.section, styles.section]}>Where it went</Text>
        {current.byCategory.map(([name, amount]) => {
          const share = Math.round((amount / current.expenses) * 100);
          return (
            <TouchableOpacity
              key={name}
              role="link"
              accessibilityLabel={`${name}, ${formatMoney(amount)}, ${share}% of spending`}
              style={styles.category}
              onPress={() => router.navigate({ pathname: '/activity', params: { month, type: 'Expense', search: name } })}
            >
              <CategoryIcon entry={{ category: name }} />
              <View style={styles.categoryDetails}>
                <View style={styles.categoryRow}>
                  <Text style={styles.categoryName}>
                    {name} <Text style={styles.categoryShare}>({share}%)</Text>
                  </Text>
                  <Text style={styles.categoryName}>{formatMoney(amount)}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.bar, { width: `${(amount / current.expenses) * 100}%` }]} />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
        {!loading && !failed && current.byCategory.length === 0 && (
          <Text style={styles.none}>No spending in {monthName(month)}.</Text>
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
    padding: 20,
    paddingBottom: 40,
  },
  failed: {
    marginBottom: 16,
    fontSize: 15,
    color: Colors.error,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingVertical: 6,
  },
  lineTotal: {
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  lineLabel: {
    fontSize: 16,
    color: Colors.secondary,
  },
  lineAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  income: {
    color: Colors.success,
  },
  negative: {
    color: Colors.error,
  },
  compare: {
    marginTop: 8,
    fontSize: 15,
    color: Colors.secondary,
  },
  section: {
    marginTop: 32,
    marginBottom: 16,
  },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  categoryDetails: {
    flex: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 16,
    color: Colors.text,
  },
  categoryShare: {
    fontSize: 14,
    color: Colors.secondary,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surface,
  },
  bar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  none: {
    fontSize: 16,
    color: Colors.secondary,
  },
});
