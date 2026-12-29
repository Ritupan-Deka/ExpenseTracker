import 'react-native-get-random-values';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { readMessages } from '../lib/messages';
import { updateData } from '../lib/storage';
import { categoryOf, dayLabel, formatMoney, toDateInput } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function MessagesScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, loading, failed } = useData();
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [skipped, setSkipped] = useState([]);
  const [toastVisible, setToastVisible] = useState(false);
  const saving = useRef(false);

  const chosen = result ? result.found.filter((payment) => !skipped.includes(payment.ref)) : [];

  const find = () => {
    setSkipped([]);
    setResult(readMessages(text, toDateInput(new Date()), entries));
  };

  const toggle = (ref) =>
    setSkipped(skipped.includes(ref) ? skipped.filter((item) => item !== ref) : [...skipped, ref]);

  const add = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      const added = chosen.map(({ day, ...payment }) => ({
        ...payment,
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
          Copy payment SMS messages from your bank and paste them here. They are parsed 100% locally on this device and never sent anywhere.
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
            <Text role="heading" style={[styles.section, { color: theme.text }]}>
              {result.found.length ? `Found ${result.found.length}. Untick any you don't want.` : 'No new payments found'}
            </Text>
            {result.found.map((payment) => {
              const ticked = !skipped.includes(payment.ref);
              return (
                <TouchableOpacity
                  key={payment.ref}
                  role="checkbox"
                  aria-checked={ticked}
                  aria-label={`${payment.description}, ${formatMoney(payment.amount)}`}
                  style={[styles.row, { borderTopColor: theme.border }]}
                  onPress={() => toggle(payment.ref)}
                >
                  <Ionicons name={ticked ? 'checkbox' : 'square-outline'} size={24} color={theme.accent} />
                  <View style={styles.details}>
                    <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>{payment.description}</Text>
                    <Text style={[styles.note, { color: theme.secondary }]}>
                      {dayLabel(payment.day)} · {payment.isIncome ? 'Income' : categoryOf(payment)}
                    </Text>
                  </View>
                  <Text style={[styles.amount, { color: payment.isIncome ? theme.success : theme.text }]}>
                    {payment.isIncome ? '+' : ''}{formatMoney(payment.amount)}
                  </Text>
                </TouchableOpacity>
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
  section: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    borderTopWidth: 1,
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
