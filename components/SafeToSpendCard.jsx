import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/themeContext';
import { formatMoney } from '../lib/summary';

/**
 * Signature Hero Card: forward-looking daily Safe to Spend metric
 * accounting for true spend and committed upcoming repeating bills.
 */
export default function SafeToSpendCard({ forecast, monthLabel, onSetBudget }) {
  const { theme } = useTheme();
  const { status, dailySafe, remaining, spent, committed, daysLeft, budget } = forecast;

  const badgeConfig = {
    'on-track': { label: 'On track', fg: theme.success, bg: theme.successSoft },
    tight: { label: 'Pace tight', fg: theme.highlight, bg: theme.highlightSoft },
    over: { label: 'Over budget', fg: theme.error, bg: theme.errorSoft },
    'no-budget': { label: 'No budget set', fg: theme.onHeader, bg: 'rgba(255,255,255,0.12)' },
  }[status];

  const spentPct = budget > 0 ? Math.min(spent / budget, 1) * 100 : 0;
  const committedPct = budget > 0 ? Math.min(committed / budget, Math.max(0, 100 - spentPct)) : 0;

  return (
    <View style={[styles.card, { backgroundColor: theme.header }]}>
      <View style={styles.topRow}>
        <Text style={[styles.eyebrow, { color: theme.onHeader }]}>
          {status === 'no-budget' ? `Spent in ${monthLabel}` : 'Safe to spend today'}
        </Text>
        <View style={[styles.pill, { backgroundColor: status === 'no-budget' ? 'rgba(255,255,255,0.12)' : badgeConfig.bg }]}>
          <Text style={[styles.pillText, { color: badgeConfig.fg }]}>{badgeConfig.label}</Text>
        </View>
      </View>

      <Text style={[styles.hero, { color: theme.headerText }]}>
        {status === 'no-budget'
          ? formatMoney(spent)
          : status === 'over'
            ? `-${formatMoney(Math.abs(remaining))}`
            : formatMoney(dailySafe)}
      </Text>

      <Text style={[styles.caption, { color: theme.onHeader }]}>
        {status === 'no-budget'
          ? 'Set a monthly budget to unlock daily allowance & burn-rate alerts.'
          : status === 'over'
            ? `Over your ${formatMoney(budget)} budget after upcoming bills.`
            : `${daysLeft === 1 ? 'Last day' : `${daysLeft} days left`} in ${monthLabel} · ${formatMoney(remaining)} flexible left`}
      </Text>

      {budget > 0 && (
        <View style={styles.meterWrap}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${spentPct}%`, backgroundColor: status === 'over' ? theme.error : theme.accent }]} />
            {committedPct > 0 && (
              <View style={[styles.fill, { width: `${committedPct}%`, backgroundColor: theme.highlight }]} />
            )}
          </View>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.onHeader }]}>True spent</Text>
              <Text style={[styles.statValue, { color: theme.headerText }]}>{formatMoney(spent)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.onHeader }]}>Upcoming bills</Text>
              <Text style={[styles.statValue, { color: committed > 0 ? theme.highlight : theme.headerText }]}>
                {formatMoney(committed)}
              </Text>
            </View>
            <View style={[styles.stat, styles.statEnd]}>
              <Text style={[styles.statLabel, { color: theme.onHeader }]}>Budget</Text>
              <Text style={[styles.statValue, { color: theme.headerText }]}>{formatMoney(budget)}</Text>
            </View>
          </View>
        </View>
      )}

      {status === 'no-budget' && (
        <TouchableOpacity
          role="button"
          style={[styles.cta, { backgroundColor: theme.accent }]}
          onPress={onSetBudget}
        >
          <Ionicons name="speedometer-outline" size={18} color={theme.onAccent} />
          <Text style={[styles.ctaText, { color: theme.onAccent }]}>Set monthly budget</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 4,
    padding: 20,
    borderRadius: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrow: {
    fontSize: 14,
    fontWeight: '500',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hero: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -1.2,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  meterWrap: {
    marginTop: 18,
  },
  track: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  fill: {
    height: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  stat: {
    flex: 1,
  },
  statEnd: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    minHeight: 44,
    borderRadius: 14,
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
