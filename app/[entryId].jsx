import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ConfirmDialog from '../components/ConfirmDialog';
import { CategoryIcon } from '../components/EntryRow';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { updateData } from '../lib/storage';
import { categoryOf, dayLabel, dayOf, effectiveAmount, formatMoney, isSplit, kindOf } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function EntryDetail() {
  const { entryId } = useLocalSearchParams();
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, loading, failed, reload } = useData();
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });
  const [confirmVisible, setConfirmVisible] = useState(false);
  const entry = entries.find((e) => e.id === entryId);

  const confirmDelete = async () => {
    setConfirmVisible(false);
    try {
      await updateData((data) => ({ ...data, entries: data.entries.filter((e) => e.id !== entryId) }));
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (error) {
      setToast({ visible: true, message: 'Failed to delete entry', isError: true });
      console.error('Delete entry error:', error);
    }
  };

  const toggleSettled = async (shareIndex) => {
    try {
      await updateData((data) => ({
        ...data,
        entries: data.entries.map((e) => {
          if (e.id !== entryId || !e.split) return e;
          const owed = e.split.owed.map((share, idx) =>
            idx === shareIndex ? { ...share, settled: !share.settled } : share
          );
          return { ...e, split: { ...e.split, owed } };
        }),
      }));
      await reload();
    } catch (error) {
      setToast({ visible: true, message: 'Could not update split', isError: true });
    }
  };

  let message = '';
  if (loading) message = 'Loading...';
  else if (failed) message = 'Your saved entries could not be read. Nothing has been changed.';
  else if (!entry) message = 'This entry no longer exists.';

  const kind = entry ? kindOf(entry) : 'expense';
  const split = entry ? isSplit(entry) : false;
  const titleMap = { expense: 'Expense', income: 'Income', transfer: 'Transfer', refund: 'Refund' };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <ConfirmDialog
        visible={confirmVisible}
        message="Are you sure you want to delete this entry?"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmVisible(false)}
      />
      <Header title={titleMap[kind] || 'Entry'} back="chevron-back" />
      {message ? (
        <Text style={[styles.empty, { color: theme.secondary }]}>{message}</Text>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={[styles.heroCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <CategoryIcon entry={entry} />
            <Text style={[styles.name, { color: theme.secondary }]}>{entry.description}</Text>
            <Text
              style={[
                styles.amount,
                { color: kind === 'income' || kind === 'refund' ? theme.success : theme.text },
              ]}
            >
              {kind === 'income' || kind === 'refund' ? '+' : ''}
              {formatMoney(split ? effectiveAmount(entry) : entry.amount)}
            </Text>
            {split && (
              <Text style={[styles.splitNote, { color: theme.secondary }]}>
                Your true share · Total bill was {formatMoney(entry.amount)}
              </Text>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.secondary }]}>Date</Text>
              <Text style={[styles.value, { color: theme.text }]}>{dayLabel(dayOf(entry))}</Text>
            </View>
            {kind === 'expense' && (
              <View style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>Category</Text>
                <Text style={[styles.value, { color: theme.text }]}>{categoryOf(entry)}</Text>
              </View>
            )}
            {entry.auto && (
              <View style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>Added by</Text>
                <Text style={[styles.value, { color: theme.text }]}>Repeating entry</Text>
              </View>
            )}
          </View>

          {split && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Split breakdown</Text>
              {entry.split.owed.map((share, idx) => (
                <TouchableOpacity
                  key={`${share.name}-${idx}`}
                  role="checkbox"
                  aria-checked={!!share.settled}
                  style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border }]}
                  onPress={() => toggleSettled(idx)}
                >
                  <View style={styles.shareLeft}>
                    <Ionicons
                      name={share.settled ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={share.settled ? theme.success : theme.accent}
                    />
                    <Text
                      style={[
                        styles.value,
                        { color: share.settled ? theme.secondary : theme.text },
                        share.settled && styles.settledText,
                      ]}
                    >
                      {share.name}
                    </Text>
                  </View>
                  <Text style={[styles.value, { color: share.settled ? theme.secondary : theme.accent }]}>
                    {share.settled ? 'Settled · ' : ''}{formatMoney(share.amount)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            role="button"
            style={[styles.editBtn, { backgroundColor: theme.accent }]}
            onPress={() => router.push({ pathname: '/add-entry', params: { entryId } })}
          >
            <Text style={[styles.editText, { color: theme.onAccent }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            role="button"
            style={styles.textButton}
            onPress={() => router.push({ pathname: '/add-entry', params: { repeatId: entryId } })}
          >
            <Text style={[styles.linkText, { color: theme.accent }]}>Add this again today</Text>
          </TouchableOpacity>

          <TouchableOpacity role="button" style={styles.textButton} onPress={() => setConfirmVisible(true)}>
            <Text style={[styles.linkText, { color: theme.error }]}>Delete</Text>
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
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  empty: {
    padding: 20,
    fontSize: 15,
  },
  heroCard: {
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 16,
    marginTop: 6,
  },
  amount: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  splitNote: {
    fontSize: 13,
  },
  card: {
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  shareLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settledText: {
    textDecorationLine: 'line-through',
  },
  label: {
    fontSize: 15,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  editBtn: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  editText: {
    fontSize: 16,
    fontWeight: '700',
  },
  textButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
