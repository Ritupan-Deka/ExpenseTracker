import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import CommonStyles from '../../constants/CommonStyles';
import Budget from '../../components/Budget';
import Header from '../../components/Header';
import SuccessToast from '../../components/SuccessToast';
import { exportCsv } from '../../lib/exportCsv';
import { saveBudget } from '../../lib/storage';
import { dayOf, sortEntries, toDateInput, totals } from '../../lib/summary';
import { useData } from '../../lib/useData';

function Item({ icon, title, note, onPress }) {
  return (
    <TouchableOpacity role="button" style={styles.item} onPress={onPress}>
      <Ionicons name={icon} size={24} color={Colors.accent} />
      <View style={styles.itemDetails}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemNote}>{note}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.secondary} />
    </TouchableOpacity>
  );
}

export default function MoreScreen() {
  const router = useRouter();
  const { entries, repeats, budget, failed, reload } = useData();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const month = toDateInput(new Date()).slice(0, 7);
  const spent = totals(entries.filter((entry) => dayOf(entry).startsWith(month))).expenses;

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
    <View style={styles.screen}>
      <SuccessToast visible={toastVisible} message={toastMessage} isError onHide={() => setToastVisible(false)} />
      <Header title="More" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.budget}>
          <Text role="heading" style={[CommonStyles.section, styles.budgetTitle]}>Monthly budget</Text>
          <Budget budget={budget} spent={spent} onSave={onSaveBudget} onError={showError} />
        </View>
        <Item
          icon="chatbubble-ellipses-outline"
          title="Paste bank messages"
          note="Turns payment texts into entries"
          onPress={() => router.push('/messages')}
        />
        <Item
          icon="repeat"
          title="Repeating entries"
          note={repeats.length ? `${repeats.length} adding ${repeats.length === 1 ? 'itself' : 'themselves'}` : 'Rent, salary and bills that add themselves'}
          onPress={() => router.push('/repeating')}
        />
        <Item icon="download-outline" title="Export as CSV" note="Save a copy you can open in Excel" onPress={onExport} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingVertical: 20,
  },
  budget: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  budgetTitle: {
    marginBottom: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 72,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  itemDetails: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  itemNote: {
    marginTop: 2,
    fontSize: 14,
    color: Colors.secondary,
  },
});
