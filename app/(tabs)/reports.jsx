import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Bars from '../../components/Bars';
import { CategoryIcon } from '../../components/EntryRow';
import Header from '../../components/Header';
import MonthSwitch from '../../components/MonthSwitch';
import { getCategoryColor } from '../../constants/Theme';
import { computeSafeToSpend, noSpendStreak } from '../../lib/forecast';
import { generateWeeklyStory } from '../../lib/insights';
import { dayLabel, dayOf, formatMoney, monthName, shiftMonth, toDateInput, totals } from '../../lib/summary';
import { useTheme } from '../../lib/themeContext';
import { useData } from '../../lib/useData';

export default function ReportsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, repeats, budget, categoryBudgets = {}, loading, failed } = useData();
  const today = toDateInput(new Date());
  const thisMonth = today.slice(0, 7);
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
  const streak = noSpendStreak(entries, today);
  const forecast = computeSafeToSpend({ entries, repeats, budget, today });
  const story = generateWeeklyStory(entries, today);

  const prevCatMap = Object.fromEntries(previous.byCategory);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Header title="Reports">
        <MonthSwitch month={month} onChange={setMonth} />
      </Header>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {failed && (
          <Text role="alert" style={[styles.failed, { color: theme.error }]}>
            Your saved entries could not be read. Nothing has been changed.
          </Text>
        )}

        {/* Summary card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.line}>
            <Text style={[styles.lineLabel, { color: theme.secondary }]}>True spent</Text>
            <Text style={[styles.lineAmount, { color: theme.text }]}>{formatMoney(current.expenses)}</Text>
          </View>
          <View style={styles.line}>
            <Text style={[styles.lineLabel, { color: theme.secondary }]}>Income</Text>
            <Text style={[styles.lineAmount, { color: theme.success }]}>{formatMoney(current.income)}</Text>
          </View>
          <View style={[styles.line, styles.lineTotal, { borderTopColor: theme.border }]}>
            <Text style={[styles.lineLabel, { color: theme.secondary }]}>
              {saved < 0 ? 'Overspent' : 'Left over'}
            </Text>
            <Text style={[styles.lineAmount, { color: saved < 0 ? theme.error : theme.accent }]}>
              {formatMoney(Math.abs(saved))}
            </Text>
          </View>
          {previous.expenses > 0 && difference !== 0 && (
            <Text style={[styles.compare, { color: theme.secondary }]}>
              {formatMoney(Math.abs(difference))} {difference > 0 ? 'more' : 'less'} than{' '}
              {month === thisMonth ? 'all of ' : ''}
              {monthName(previousMonth)}
            </Text>
          )}
        </View>

        {/* Forward-looking forecast + no-spend streak */}
        {month === thisMonth && (
          <View style={styles.metricsRow}>
            <View style={[styles.metricCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="trending-up" size={18} color={theme.accent} />
              <Text style={[styles.metricLabel, { color: theme.secondary }]}>Projected end</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>
                {formatMoney(forecast.projectedMonthEnd)}
              </Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="flame" size={18} color={theme.highlight} />
              <Text style={[styles.metricLabel, { color: theme.secondary }]}>No-spend streak</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>
                {streak} {streak === 1 ? 'day' : 'days'}
              </Text>
            </View>
          </View>
        )}

        {/* Weekly Money Story (no-guilt 7-day recap) */}
        {month === thisMonth && entries.length > 0 && (
          <View style={[styles.storyCard, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
            <View style={styles.storyHeader}>
              <Ionicons name="sparkles" size={16} color={theme.accent} />
              <Text style={[styles.storyEyebrow, { color: theme.accent }]}>Weekly money story</Text>
            </View>
            <Text style={[styles.storyHeadline, { color: theme.text }]}>
              {formatMoney(story.spent)} spent in the last 7 days
              {story.deltaPct !== null && story.deltaPct !== 0
                ? ` (${story.deltaPct > 0 ? '↑' : '↓'}${Math.abs(story.deltaPct)}% vs last week)`
                : ''}
            </Text>
            <View style={styles.storyBullets}>
              <Text style={[styles.storyItem, { color: theme.secondary }]}>
                • {story.noSpendDays} zero-spend {story.noSpendDays === 1 ? 'day' : 'days'} this week
              </Text>
              {story.biggestDay && (
                <Text style={[styles.storyItem, { color: theme.secondary }]}>
                  • Biggest day: {dayLabel(story.biggestDay.day)} ({formatMoney(story.biggestDay.amount)})
                </Text>
              )}
              {story.biggestDrop && (
                <Text style={[styles.storyItem, { color: theme.success }]}>
                  • {story.biggestDrop.category} dropped {story.biggestDrop.pct}% ({formatMoney(story.biggestDrop.drop)} saved)
                </Text>
              )}
            </View>
          </View>
        )}

        {/* 6-month trend */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Six months</Text>
          <Bars
            values={spent}
            active={months.indexOf(month)}
            height={110}
            gap={12}
            color={theme.barMuted}
            activeColor={theme.accent}
            labels={months.map((name, index) => ({
              short: monthName(name, 'short'),
              full: `${monthName(name)}, ${formatMoney(spent[index])} spent`,
            }))}
            onPress={(index) => setMonth(months[index])}
          />
        </View>

        {/* Category breakdown with optional micro-budget caps */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.sectionHeaderRow}>
            <Text role="heading" style={[styles.sectionTitle, styles.noMargin, { color: theme.text }]}>
              Where it went
            </Text>
            <TouchableOpacity role="button" onPress={() => router.push('/category-budgets')}>
              <Text style={[styles.capLink, { color: theme.accent }]}>Set caps</Text>
            </TouchableOpacity>
          </View>
          {current.byCategory.map(([name, amount]) => {
            const share = Math.round((amount / current.expenses) * 100);
            const palette = getCategoryColor(name, theme.isDark);
            const prevAmt = prevCatMap[name] || 0;
            const deltaPct = prevAmt > 0 ? Math.round(((amount - prevAmt) / prevAmt) * 100) : null;
            const cap = Number(categoryBudgets[name]) || 0;
            const barWidth = cap > 0 ? Math.min(amount / cap, 1) * 100 : (amount / current.expenses) * 100;
            const barColor =
              cap > 0
                ? amount > cap
                  ? theme.error
                  : amount >= cap * 0.8
                    ? theme.highlight
                    : palette.fg
                : palette.fg;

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
                    <Text style={[styles.categoryName, { color: theme.text }]}>
                      {name} <Text style={{ color: theme.secondary, fontSize: 13 }}>({share}%)</Text>
                    </Text>
                    <View style={styles.rightMeta}>
                      {deltaPct !== null && deltaPct !== 0 && (
                        <Text style={[styles.delta, { color: deltaPct > 0 ? theme.error : theme.success }]}>
                          {deltaPct > 0 ? '↑' : '↓'}{Math.abs(deltaPct)}%
                        </Text>
                      )}
                      <Text style={[styles.categoryAmt, { color: cap > 0 && amount > cap ? theme.error : theme.text }]}>
                        {formatMoney(amount)}
                        {cap > 0 ? <Text style={{ color: theme.secondary, fontSize: 12 }}> / {formatMoney(cap)}</Text> : null}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.track, { backgroundColor: theme.surfaceAlt }]}>
                    <View style={[styles.bar, { width: `${barWidth}%`, backgroundColor: barColor }]} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
          {!loading && !failed && current.byCategory.length === 0 && (
            <Text style={[styles.none, { color: theme.secondary }]}>No spending in {monthName(month)}.</Text>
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
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  failed: {
    fontSize: 14,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  storyCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  storyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  storyEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  storyHeadline: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  storyBullets: {
    marginTop: 2,
    gap: 3,
  },
  storyItem: {
    fontSize: 13,
    lineHeight: 19,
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
  },
  lineLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  lineAmount: {
    fontSize: 19,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  compare: {
    marginTop: 8,
    fontSize: 13,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  noMargin: {
    marginBottom: 0,
  },
  capLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  categoryDetails: {
    flex: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '600',
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  delta: {
    fontSize: 12,
    fontWeight: '700',
  },
  categoryAmt: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  bar: {
    height: 8,
    borderRadius: 4,
  },
  none: {
    fontSize: 14,
  },
});
