import 'react-native-get-random-values';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { getCategoryColor } from '../constants/Theme';
import { flagDuplicatePayments } from '../lib/insights';
import { readMessages } from '../lib/messages';
import { updateData } from '../lib/storage';
import { CATEGORIES, categoryOf, dayLabel, formatMoney, toDateInput } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function MessagesScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, loading, failed } = useData();
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [skipped, setSkipped] = useState([]);
  const [categoryOverrides, setCategoryOverrides] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const saving = useRef(false);

  const chosen = result ? result.found.filter((payment) => !skipped.includes(payment.ref)) : [];

  const find = () => {
    const parsed = readMessages(text, toDateInput(new Date()), entries);
    const flagged = flagDuplicatePayments(parsed.found, entries);
    // Pre-untick likely duplicates so users don't accidentally double-log
    const autoSkip = flagged.filter((p) => p.likelyDuplicate).map((p) => p.ref);
    setSkipped(autoSkip);
    setCategoryOverrides({});
    setResult({ ...parsed, found: flagged });
  };

  const toggle = (ref) =>
    setSkipped(skipped.includes(ref) ? skipped.filter((item) => item !== ref) : [...skipped, ref]);

  const toggleAll = () => {
    if (!result) return;
    if (skipped.length === 0) setSkipped(result.found.map((p) => p.ref));
    else setSkipped([]);
  };

  const cycleCategory = (payment) => {
    const current = categoryOverrides[payment.ref] || categoryOf(payment);
    const nextIdx = (CATEGORIES.indexOf(current) + 1) % CATEGORIES.length;
    setCategoryOverrides((prev) => ({ ...prev, [payment.ref]: CATEGORIES[nextIdx] }));
  };

  const add = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      const added = chosen.map(({ day, likelyDuplicate, ...payment }) => ({
        ...payment,
        category: payment.isIncome ? undefined : (categoryOverrides[payment.ref] || payment.category),
        kind: payment.isIncome ? 'income' : 'expense',
        id: uuidv4(),
        date: new Date(`${day}T12:00`).toISOString(),
        createdAt: Date.now(),
      }));
      await updateData((data) => ({ ...data, entries: [...data.entries, ...added] }));
      router.dismissTo('/');
    } catch (error) {
      saving.current = false;
      setToastVisible(true);
      console.error('Add messages error:', error);
    }
  };

  const disabled = !text.trim() || loading || failed;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast visible={toastVisible} message="Failed to save these entries" isError onHide={() => setToastVisible(false)} />
      <Header title="Paste bank messages" back="chevron-back" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.help, { color: theme.secondary }]}>
          Paste bank or UPI SMS messages below. Parsed 100% on device — tap any category badge to change it before saving.
        </Text>
        <TextInput
          multiline
          placeholder="Rs 250 debited from A/c XX1234 on 05-12-26 to VPA swiggy@ybl"
          placeholderTextColor={theme.secondary}
          value={text}
          onChangeText={(value) => {
            setText(value);
            setResult(null);
          }}
          style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
          accessibilityLabel="Bank messages"
        />
        {!result && (
          <TouchableOpacity
            role="button"
            disabled={disabled}
            style={[styles.button, { backgroundColor: theme.accent }, disabled && styles.disabled]}
            onPress={find}
          >
            <Text style={[styles.buttonText, { color: theme.onAccent }]}>Find payments</Text>
          </TouchableOpacity>
        )}
        {failed && (
          <Text role="alert" style={[styles.failed, { color: theme.error }]}>
            Your saved entries could not be read, so nothing can be added.
          </Text>
        )}

        {result && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Text role="heading" style={[styles.section, { color: theme.text }]}>
                {result.found.length ? `Found ${result.found.length}` : 'No new payments found'}
              </Text>
              {result.found.length > 1 && (
                <TouchableOpacity role="button" onPress={toggleAll}>
                  <Text style={[styles.bulkLink, { color: theme.accent }]}>
                    {skipped.length === 0 ? 'Untick all' : 'Tick all'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {result.found.map((payment) => {
              const ticked = !skipped.includes(payment.ref);
              const cat = categoryOverrides[payment.ref] || categoryOf(payment);
              const palette = getCategoryColor(cat, theme.isDark);
              return (
                <View key={payment.ref} style={[styles.row, { borderTopColor: theme.border }]}>
                  <TouchableOpacity
                    role="checkbox"
                    aria-checked={ticked}
                    aria-label={`${payment.description}, ${formatMoney(payment.amount)}`}
                    style={styles.checkWrap}
                    onPress={() => toggle(payment.ref)}
                  >
                    <Ionicons name={ticked ? 'checkbox' : 'square-outline'} size={24} color={theme.accent} />
                  </TouchableOpacity>
                  <View style={styles.details}>
                    <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>{payment.description}</Text>
                    <View style={styles.metaRow}>
                      <Text style={[styles.note, { color: theme.secondary }]}>{dayLabel(payment.day)}</Text>
                      {!payment.isIncome && (
                        <TouchableOpacity
                          role="button"
                          aria-label={`Change category for ${payment.description}, currently ${cat}`}
                          style={[styles.catBadge, { backgroundColor: palette.bg }]}
                          onPress={() => cycleCategory(payment)}
                        >
                          <Text style={[styles.catBadgeText, { color: palette.fg }]}>{cat}</Text>
                        </TouchableOpacity>
                      )}
                      {payment.likelyDuplicate && (
                        <View style={[styles.dupBadge, { backgroundColor: theme.highlightSoft }]}>
                          <Text style={[styles.dupBadgeText, { color: theme.highlight }]}>Possible duplicate</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={[styles.amount, { color: payment.isIncome ? theme.success : theme.text }]}>
                    {payment.isIncome ? '+' : ''}{formatMoney(payment.amount)}
                  </Text>
                </View>
              );
            })}

            {result.repeated > 0 && (
              <Text style={[styles.meta, { color: theme.secondary }]}>
                Skipped {result.repeated} already added.
              </Text>
            )}
            {result.unread > 0 && (
              <Text style={[styles.meta, { color: theme.secondary }]}>
                Couldn't read a payment in {result.unread}.
              </Text>
            )}
            {chosen.length > 0 && (
              <TouchableOpacity
                role="button"
                style={[styles.button, styles.addBtn, { backgroundColor: theme.accent }]}
                onPress={add}
              >
                <Text style={[styles.buttonText, { color: theme.onAccent }]}>
                  Add {chosen.length} {chosen.length === 1 ? 'entry' : 'entries'}
                </Text>
              </TouchableOpacity>
            )}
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
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  help: {
    fontSize: 14,
    lineHeight: 21,
  },
  box: {
    minHeight: 150,
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  button: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    marginTop: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
  failed: {
    fontSize: 14,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  section: {
    fontSize: 16,
    fontWeight: '700',
  },
  bulkLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  checkWrap: {
    minWidth: 32,
    minHeight: 36,
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  note: {
    fontSize: 12,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  dupBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  dupBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  meta: {
    fontSize: 13,
    marginTop: 8,
  },
});
