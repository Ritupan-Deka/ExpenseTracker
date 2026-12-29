import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../constants/Colors';
import CommonStyles from '../constants/CommonStyles';
import ConfirmDialog from '../components/ConfirmDialog';
import { CategoryIcon } from '../components/EntryRow';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { nextDay } from '../lib/repeats';
import { updateData } from '../lib/storage';
import { dayLabel, formatMoney } from '../lib/summary';
import { useData } from '../lib/useData';

export default function RepeatingScreen() {
  const router = useRouter();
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
    <View style={styles.screen}>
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
        {repeats.map((repeat) => (
          <View key={repeat.id} style={styles.row}>
            <CategoryIcon entry={repeat} />
            <View style={styles.details}>
              <Text numberOfLines={1} style={styles.name}>{repeat.description}, {formatMoney(repeat.amount)}</Text>
              <Text style={styles.note}>Every {repeat.every}, next {dayLabel(nextDay(repeat))}</Text>
            </View>
            <TouchableOpacity role="button" aria-label={`Stop ${repeat.description}`} style={styles.stop} onPress={() => setPendingStop(repeat)}>
              <Text style={styles.stopText}>Stop</Text>
            </TouchableOpacity>
          </View>
        ))}
        {!loading && (
          <Text style={styles.help}>
            {failed
              ? 'Your saved data could not be read. Nothing has been changed.'
              : 'To add one, create an entry and choose "Every week" or "Every month". Stopping one keeps the entries it already added.'}
          </Text>
        )}
        <TouchableOpacity role="button" style={[CommonStyles.button, styles.add]} onPress={() => router.push({ pathname: '/add-entry', params: { every: 'month' } })}>
          <Text style={CommonStyles.buttonText}>Add a repeating entry</Text>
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
    padding: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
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
    fontSize: 14,
    color: Colors.secondary,
  },
  stop: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  stopText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.error,
  },
  help: {
    marginVertical: 12,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.secondary,
  },
  add: {
    marginTop: 8,
  },
});
