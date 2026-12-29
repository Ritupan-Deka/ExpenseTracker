import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import ConfirmDialog from '../components/ConfirmDialog';
import { CategoryIcon } from '../components/EntryRow';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { nextDay } from '../lib/repeats';
import { updateData } from '../lib/storage';
import { dayLabel, formatMoney } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function RepeatingScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { repeats, loading, failed, reload } = useData();
  const [toastVisible, setToastVisible] = useState(false);
  const [pendingStop, setPendingStop] = useState(null);

  const confirmStop = async () => {
    const id = pendingStop?.id;
    setPendingStop(null);
    if (!id) return;
    try {
      await updateData((data) => ({ ...data, repeats: data.repeats.filter((repeat) => repeat.id !== id) }));
      await reload();
    } catch (error) {
      setToastVisible(true);
      console.error('Stop repeat error:', error);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast visible={toastVisible} message="Failed to stop this entry" isError onHide={() => setToastVisible(false)} />
      <ConfirmDialog
        visible={!!pendingStop}
        title="Stop repeating?"
        confirmLabel="Stop"
        message={pendingStop ? `Stop adding "${pendingStop.description}" automatically? Existing entries will be kept.` : ''}
        onConfirm={confirmStop}
        onCancel={() => setPendingStop(null)}
      />
      <Header title="Repeating entries" back="chevron-back" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {repeats.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {repeats.map((repeat, index) => (
              <View
                key={repeat.id}
                style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
              >
                <CategoryIcon entry={repeat} />
                <View style={styles.details}>
                  <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                    {repeat.description} · {formatMoney(repeat.amount)}
                  </Text>
                  <Text style={[styles.note, { color: theme.secondary }]}>
                    Every {repeat.every} · next {dayLabel(nextDay(repeat))}
                  </Text>
                </View>
                <TouchableOpacity
                  role="button"
                  aria-label={`Stop ${repeat.description}`}
                  style={styles.stop}
                  onPress={() => setPendingStop(repeat)}
                >
                  <Text style={[styles.stopText, { color: theme.error }]}>Stop</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {!loading && (
          <Text style={[styles.help, { color: theme.secondary }]}>
            {failed
              ? 'Your saved data could not be read. Nothing has been changed.'
              : 'Repeating bills are automatically factored into your Safe-to-Spend allowance on Home.'}
          </Text>
        )}

        <TouchableOpacity
          role="button"
          style={[styles.addBtn, { backgroundColor: theme.accent }]}
          onPress={() => router.push({ pathname: '/add-entry', params: { every: 'month' } })}
        >
          <Text style={[styles.addText, { color: theme.onAccent }]}>Add a repeating entry</Text>
        </TouchableOpacity>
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
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
  },
  details: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    marginTop: 2,
    fontSize: 13,
  },
  stop: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  stopText: {
    fontSize: 14,
    fontWeight: '700',
  },
  help: {
    fontSize: 14,
    lineHeight: 21,
    paddingHorizontal: 4,
  },
  addBtn: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
