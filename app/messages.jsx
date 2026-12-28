import 'react-native-get-random-values';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import Colors from '../constants/Colors';
import CommonStyles from '../constants/CommonStyles';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { readMessages } from '../lib/messages';
import { updateData } from '../lib/storage';
import { categoryOf, dayLabel, formatMoney, toDateInput } from '../lib/summary';
import { useData } from '../lib/useData';

export default function MessagesScreen() {
  const router = useRouter();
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

  return (
    <View style={styles.screen}>
      <SuccessToast visible={toastVisible} message="Failed to save these entries" isError onHide={() => setToastVisible(false)} />
      <Header title="Paste bank messages" back="chevron-back" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content}>
        <Text style={styles.help}>
          Copy payment messages from your bank and paste them here, with a blank line between each. They are read on this device and are not sent anywhere or kept.
        </Text>
        <TextInput
          multiline
          placeholder="Rs 250 debited from A/c XX1234 on 05-12-26 to VPA swiggy@ybl"
          placeholderTextColor={Colors.secondary}
          value={text}
          onChangeText={(value) => {
            setText(value);
            setResult(null);
          }}
          style={styles.box}
          accessibilityLabel="Bank messages"
        />
        {!result && (
          <TouchableOpacity
            role="button"
            disabled={!text.trim() || loading || failed}
            style={[CommonStyles.button, (!text.trim() || loading || failed) && styles.disabled]}
            onPress={find}
          >
            <Text style={CommonStyles.buttonText}>Find payments</Text>
          </TouchableOpacity>
        )}
        {failed && <Text role="alert" style={styles.failed}>Your saved entries could not be read, so nothing can be added.</Text>}

        {result && (
          <>
            <Text role="heading" style={CommonStyles.section}>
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
                  style={styles.row}
                  onPress={() => toggle(payment.ref)}
                >
                  <Ionicons name={ticked ? 'checkbox' : 'square-outline'} size={26} color={Colors.accent} />
                  <View style={styles.details}>
                    <Text numberOfLines={1} style={styles.name}>{payment.description}</Text>
                    <Text style={styles.note}>{dayLabel(payment.day)}, {payment.isIncome ? 'Income' : categoryOf(payment)}</Text>
                  </View>
                  <Text style={[styles.amount, payment.isIncome && styles.income]}>
                    {payment.isIncome ? '+' : ''}{formatMoney(payment.amount)}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {result.repeated > 0 && <Text style={styles.help}>Skipped {result.repeated} already added.</Text>}
            {result.unread > 0 && <Text style={styles.help}>Couldn't find a payment in {result.unread}. Add those by hand if they matter.</Text>}
            {chosen.length > 0 && (
              <TouchableOpacity role="button" style={CommonStyles.button} onPress={add}>
                <Text style={CommonStyles.buttonText}>Add {chosen.length} {chosen.length === 1 ? 'entry' : 'entries'}</Text>
              </TouchableOpacity>
            )}
          </>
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
    gap: 16,
  },
  help: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.secondary,
  },
  box: {
    minHeight: 160,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  disabled: {
    opacity: 0.4,
  },
  failed: {
    fontSize: 15,
    color: Colors.error,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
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
  amount: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  income: {
    color: Colors.success,
  },
});
