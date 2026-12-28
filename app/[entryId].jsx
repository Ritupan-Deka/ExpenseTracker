import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Colors from '../constants/Colors';
import CommonStyles from '../constants/CommonStyles';
import ConfirmDialog from '../components/ConfirmDialog';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { updateData } from '../lib/storage';
import { categoryOf, dayLabel, dayOf, formatMoney } from '../lib/summary';
import { useData } from '../lib/useData';

export default function EntryDetail() {
  const { entryId } = useLocalSearchParams();
  const router = useRouter();
  const { entries, loading, failed } = useData();
  const [toastVisible, setToastVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const entry = entries.find((e) => e.id === entryId);

  const confirmDelete = async () => {
    setConfirmVisible(false);
    try {
      await updateData((data) => ({ ...data, entries: data.entries.filter((e) => e.id !== entryId) }));
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (error) {
      setToastVisible(true);
      console.error('Delete entry error:', error);
    }
  };

  let message = '';
  if (loading) message = 'Loading...';
  else if (failed) message = 'Your saved entries could not be read. Nothing has been changed.';
  else if (!entry) message = 'This entry no longer exists.';

  return (
    <View style={styles.screen}>
      <SuccessToast visible={toastVisible} message="Failed to delete entry" isError onHide={() => setToastVisible(false)} />
      <ConfirmDialog
        visible={confirmVisible}
        message="Are you sure you want to delete this entry?"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmVisible(false)}
      />
      <Header title={entry?.isIncome ? 'Income' : 'Expense'} back="chevron-back" />
      {message ? (
        <Text style={CommonStyles.emptyText}>{message}</Text>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text style={styles.name}>{entry.description}</Text>
          <Text style={[styles.amount, entry.isIncome && styles.income]}>
            {entry.isIncome ? '+' : ''}{formatMoney(entry.amount)}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Date</Text>
            <Text style={styles.value}>{dayLabel(dayOf(entry))}</Text>
          </View>
          {!entry.isIncome && (
            <View style={styles.row}>
              <Text style={styles.label}>Category</Text>
              <Text style={styles.value}>{categoryOf(entry)}</Text>
            </View>
          )}
          {entry.auto && (
            <View style={styles.row}>
              <Text style={styles.label}>Added by</Text>
              <Text style={styles.value}>Repeating entry</Text>
            </View>
          )}
          <TouchableOpacity
            role="button"
            style={[CommonStyles.button, styles.edit]}
            onPress={() => router.push({ pathname: '/add-entry', params: { entryId } })}
          >
            <Text style={CommonStyles.buttonText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            role="button"
            style={styles.textButton}
            onPress={() => router.push({ pathname: '/add-entry', params: { repeatId: entryId } })}
          >
            <Text style={CommonStyles.linkText}>Add this again today</Text>
          </TouchableOpacity>
          <TouchableOpacity role="button" style={styles.textButton} onPress={() => setConfirmVisible(true)}>
            <Text style={[CommonStyles.linkText, styles.delete]}>Delete</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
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
  name: {
    fontSize: 18,
    color: Colors.secondary,
  },
  amount: {
    marginBottom: 20,
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
    color: Colors.text,
  },
  income: {
    color: Colors.success,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  label: {
    fontSize: 16,
    color: Colors.secondary,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  edit: {
    marginTop: 20,
    marginBottom: 8,
  },
  textButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delete: {
    color: Colors.error,
  },
});
