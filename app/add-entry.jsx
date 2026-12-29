import 'react-native-get-random-values';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import Chips from '../components/Chips';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { guessCategory } from '../lib/categories';
import { loadData, updateData } from '../lib/storage';
import { CATEGORIES, categoryOf, formatMoney, kindOf, parseAmount, toDateInput, usualEntries } from '../lib/summary';
import { useTheme } from '../lib/themeContext';

const yesterday = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date;
};

const REPEATS = { Never: '', 'Every week': 'week', 'Every month': 'month' };
const KINDS = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

export default function AddEntryScreen() {
  const { entryId, repeatId, every: startEvery } = useLocalSearchParams();
  const isEditing = !!entryId;
  const { theme, currencySymbol } = useTheme();
  const [history, setHistory] = useState([]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Other');
  const [categoryPicked, setCategoryPicked] = useState(false);
  const [every, setEvery] = useState(startEvery === 'month' ? 'month' : '');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [kind, setKind] = useState('expense');
  const [splitOn, setSplitOn] = useState(false);
  const [splitPeople, setSplitPeople] = useState('2');
  const [splitNames, setSplitNames] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastIsError, setToastIsError] = useState(true);
  const saving = useRef(false);
  const filledAmount = useRef('');
  const amountInput = useRef(null);
  const router = useRouter();

  const isIncome = kind === 'income';

  const showError = (message) => {
    setToastIsError(true);
    setToastMessage(message);
    setToastVisible(true);
  };

  useEffect(() => {
    const loadEntry = async () => {
      try {
        const { entries } = await loadData();
        setHistory(entries);
        const sourceId = entryId || repeatId;
        if (!sourceId) return;
        const entry = entries.find((e) => e.id === sourceId);
        if (!entry) {
          showError('Entry not found');
          return;
        }
        setAmount(entry.amount.toString());
        setDescription(entry.description);
        setCategory(categoryOf(entry));
        setCategoryPicked(true);
        if (entryId) setDate(new Date(entry.date || Date.now()));
        setKind(kindOf(entry));
        if (entry.split && Array.isArray(entry.split.owed) && entry.split.owed.length > 0) {
          setSplitOn(true);
          setSplitPeople(String(entry.split.owed.length + 1));
          setSplitNames(entry.split.owed.map((o) => o.name).join(', '));
        }
      } catch (error) {
        showError('Failed to read your saved entries');
        console.error('Load entry error:', error);
      }
    };
    loadEntry();
  }, [entryId, repeatId]);

  const usual = isEditing || kind === 'transfer' ? [] : usualEntries(history, isIncome, description);
  const usualNames = usual.map((entry) => entry.description);

  const describe = (text) => {
    setDescription(text);
    if (!categoryPicked) setCategory(guessCategory(text, history));
  };

  const pickCategory = (name) => {
    setCategory(name);
    setCategoryPicked(true);
  };

  const fillFrom = (name) => {
    const entry = usual.find((e) => e.description === name);
    setDescription(entry.description);
    setCategory(categoryOf(entry));
    setCategoryPicked(true);
    if (!amount || amount === filledAmount.current) {
      filledAmount.current = entry.amount.toString();
      setAmount(filledAmount.current);
    }
  };

  const today = toDateInput(new Date());
  const quickDate = { [today]: 'Today', [toDateInput(yesterday())]: 'Yesterday' }[toDateInput(date)];

  const parsedPreview = parseAmount(amount);
  const peopleCount = Math.max(2, Math.min(20, parseInt(splitPeople, 10) || 2));
  const perPersonPreview = parsedPreview ? Math.round((parsedPreview / peopleCount) * 100) / 100 : 0;

  const buildSplit = (parsedAmount) => {
    if (kind !== 'expense' || !splitOn) return undefined;
    const count = Math.max(2, Math.min(20, parseInt(splitPeople, 10) || 2));
    const each = Math.round((parsedAmount / count) * 100) / 100;
    const names = splitNames
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    const owed = [];
    for (let i = 0; i < count - 1; i++) {
      owed.push({
        name: names[i] || `Friend ${i + 1}`,
        amount: each,
        settled: false,
      });
    }
    const owedTotal = owed.reduce((sum, item) => sum + item.amount, 0);
    const myShare = Math.max(0, Math.round((parsedAmount - owedTotal) * 100) / 100);
    return { total: parsedAmount, myShare, owed };
  };

  const handleSave = async (addAnother) => {
    if (saving.current) return;
    const parsedAmount = parseAmount(amount);
    if (!parsedAmount) {
      showError('Enter an amount like 250 or 99.50');
      return;
    }
    if (!description.trim()) {
      showError('Please enter a description');
      return;
    }
    if (toDateInput(date) > toDateInput(new Date())) {
      showError('Date cannot be in the future');
      return;
    }
    saving.current = true;
    try {
      const id = isEditing ? entryId : uuidv4();
      const split = buildSplit(parsedAmount);
      const details = {
        amount: parsedAmount,
        description: description.trim(),
        category: kind === 'expense' ? category : undefined,
        isIncome,
        kind,
        split,
      };
      const updated = await updateData((data) => {
        if (isEditing) {
          if (!data.entries.some((e) => e.id === id)) throw new Error('Entry not found');
          return {
            ...data,
            entries: data.entries.map((e) => (e.id === id ? { ...e, ...details, date: date.toISOString() } : e)),
          };
        }
        return {
          entries: [...data.entries, { id, ...details, date: date.toISOString(), createdAt: Date.now() }],
          repeats: every
            ? [...data.repeats, { id, ...details, every, startDay: toDateInput(date), count: 1 }]
            : data.repeats,
        };
      });

      setToastIsError(false);
      setToastMessage(isEditing ? 'Entry updated!' : 'Entry saved!');
      setToastVisible(true);
      if (addAnother) {
        setHistory(updated.entries);
        setAmount('');
        setDescription('');
        setCategory('Other');
        setCategoryPicked(false);
        setEvery('');
        setSplitOn(false);
        setSplitNames('');
        saving.current = false;
        amountInput.current?.focus();
        return;
      }
      setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/')), 650);
    } catch (error) {
      saving.current = false;
      showError('Failed to save entry');
      console.error('Save entry error:', error);
    }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast visible={toastVisible} message={toastMessage} isError={toastIsError} onHide={() => setToastVisible(false)} />
      <Header title={isEditing ? 'Edit entry' : 'Add entry'} back="close" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={[styles.typeContainer, { backgroundColor: theme.surfaceAlt }]} role="radiogroup" aria-label="Entry type">
          {KINDS.map((option) => {
            const active = kind === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                role="radio"
                aria-checked={active}
                style={[styles.typeButton, active && { backgroundColor: theme.surface }]}
                onPress={() => setKind(option.key)}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    { color: active ? theme.text : theme.secondary },
                    active && styles.typeButtonTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {usual.length > 0 && (
          <>
            <Text style={[styles.label, { color: theme.text }]}>Tap to fill in</Text>
            <Chips label="Fill in from past entries" options={usualNames} value={description} onChange={fillFrom} />
          </>
        )}

        <Text style={[styles.label, { color: theme.text }]}>Amount</Text>
        <TextInput
          ref={amountInput}
          autoFocus={!isEditing}
          placeholder={`${currencySymbol}0`}
          placeholderTextColor={theme.secondary}
          keyboardType="decimal-pad"
          maxLength={15}
          value={amount}
          onChangeText={setAmount}
          style={[styles.amount, { borderBottomColor: theme.accent, color: theme.text }]}
          accessibilityLabel="Entry amount"
        />

        <Text style={[styles.label, { color: theme.text }]}>Description</Text>
        <TextInput
          placeholder={kind === 'transfer' ? 'e.g. Savings account transfer' : 'What was it for?'}
          placeholderTextColor={theme.secondary}
          value={description}
          onChangeText={describe}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
          accessibilityLabel="Entry description"
        />

        {kind === 'expense' && (
          <>
            <Text style={[styles.label, { color: theme.text }]}>
              {!categoryPicked && category !== 'Other' ? 'Category (auto-picked)' : 'Category'}
            </Text>
            <Chips label="Category" options={CATEGORIES} value={category} onChange={pickCategory} />

            {/* One-tap Split bill card */}
            <TouchableOpacity
              role="button"
              style={[
                styles.splitToggle,
                {
                  backgroundColor: splitOn ? theme.accentSoft : theme.surface,
                  borderColor: splitOn ? theme.accent : theme.border,
                },
              ]}
              onPress={() => setSplitOn((prev) => !prev)}
            >
              <Ionicons name="people-outline" size={20} color={splitOn ? theme.accent : theme.secondary} />
              <View style={styles.splitTextWrap}>
                <Text style={[styles.splitTitle, { color: theme.text }]}>Split with friends</Text>
                <Text style={[styles.splitSub, { color: theme.secondary }]}>
                  {splitOn && parsedPreview
                    ? `Your true share: ${formatMoney(perPersonPreview)} (${peopleCount} ways)`
                    : 'Only count your share in monthly spend'}
                </Text>
              </View>
              <Ionicons
                name={splitOn ? 'checkbox' : 'square-outline'}
                size={22}
                color={splitOn ? theme.accent : theme.secondary}
              />
            </TouchableOpacity>

            {splitOn && (
              <View style={[styles.splitBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.label, { color: theme.text }]}>People (including you)</Text>
                <TextInput
                  keyboardType="number-pad"
                  value={splitPeople}
                  onChangeText={setSplitPeople}
                  maxLength={2}
                  style={[styles.input, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
                  accessibilityLabel="Number of people"
                />
                <Text style={[styles.label, { color: theme.text }]}>Friends' names (comma separated, optional)</Text>
                <TextInput
                  placeholder="e.g. Ami, Raj"
                  placeholderTextColor={theme.secondary}
                  value={splitNames}
                  onChangeText={setSplitNames}
                  style={[styles.input, styles.lastInput, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
                  accessibilityLabel="Friends names"
                />
              </View>
            )}
          </>
        )}

        <Text style={[styles.label, { color: theme.text }]}>Date</Text>
        <Chips
          label="Quick date"
          options={['Today', 'Yesterday']}
          value={quickDate}
          onChange={(option) => setDate(option === 'Today' ? new Date() : yesterday())}
        />
        {Platform.OS === 'web' ? (
          <input
            type="date"
            aria-label="Entry date"
            value={toDateInput(date)}
            max={toDateInput(new Date())}
            onChange={(e) => e.target.value && setDate(new Date(`${e.target.value}T12:00`))}
            style={StyleSheet.flatten([
              styles.input,
              styles.webDate,
              { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
            ])}
          />
        ) : (
          <TouchableOpacity
            style={[styles.input, styles.dateButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={[styles.dateText, { color: theme.text }]}>{date.toLocaleDateString()}</Text>
          </TouchableOpacity>
        )}

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            onChange={onDateChange}
            maximumDate={new Date()}
          />
        )}

        {!isEditing && kind !== 'transfer' && (
          <>
            <Text style={[styles.label, { color: theme.text }]}>Repeat</Text>
            <Chips
              label="Repeat"
              options={Object.keys(REPEATS)}
              value={Object.keys(REPEATS).find((name) => REPEATS[name] === every)}
              onChange={(name) => setEvery(REPEATS[name])}
            />
          </>
        )}

        <TouchableOpacity
          role="button"
          style={[styles.saveButton, { backgroundColor: theme.accent }]}
          onPress={() => handleSave(false)}
        >
          <Text style={[styles.saveText, { color: theme.onAccent }]}>
            {isEditing ? 'Update entry' : 'Save entry'}
          </Text>
        </TouchableOpacity>

        {!isEditing && (
          <TouchableOpacity role="button" style={styles.anotherButton} onPress={() => handleSave(true)}>
            <Text style={[styles.anotherText, { color: theme.accent }]}>Save and add another</Text>
          </TouchableOpacity>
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
    paddingBottom: 40,
  },
  typeContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 16,
    padding: 4,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  typeButtonTextActive: {
    fontWeight: '700',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  amount: {
    marginBottom: 18,
    paddingVertical: 6,
    borderBottomWidth: 2,
    fontSize: 38,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  input: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    fontSize: 16,
  },
  lastInput: {
    marginBottom: 0,
  },
  splitToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  splitTextWrap: {
    flex: 1,
  },
  splitTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  splitSub: {
    fontSize: 12,
    marginTop: 2,
  },
  splitBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  dateButton: {
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 16,
  },
  webDate: {
    fontFamily: 'system-ui',
    borderStyle: 'solid',
  },
  saveButton: {
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
  },
  anotherButton: {
    minHeight: 48,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anotherText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
