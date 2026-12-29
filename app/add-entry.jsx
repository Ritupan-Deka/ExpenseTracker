import 'react-native-get-random-values';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { v4 as uuidv4 } from 'uuid';
import Colors from '../constants/Colors';
import CommonStyles from '../constants/CommonStyles';
import Chips from '../components/Chips';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { guessCategory } from '../lib/categories';
import { loadData, updateData } from '../lib/storage';
import { CATEGORIES, categoryOf, parseAmount, toDateInput, usualEntries } from '../lib/summary';

const yesterday = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date;
};

const REPEATS = { Never: '', 'Every week': 'week', 'Every month': 'month' };

export default function AddEntryScreen() {
  const { entryId, repeatId, every: startEvery } = useLocalSearchParams();
  const isEditing = !!entryId;
  const [history, setHistory] = useState([]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Other');
  const [categoryPicked, setCategoryPicked] = useState(false);
  const [every, setEvery] = useState(startEvery === 'month' ? 'month' : '');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isIncome, setIsIncome] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastIsError, setToastIsError] = useState(true);
  const saving = useRef(false);
  const filledAmount = useRef('');
  const amountInput = useRef(null);
  const router = useRouter();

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
        setIsIncome(entry.isIncome);
      } catch (error) {
        showError('Failed to read your saved entries');
        console.error('Load entry error:', error);
      }
    };
    loadEntry();
  }, [entryId, repeatId]);

  const usual = isEditing ? [] : usualEntries(history, isIncome, description);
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
      const details = {
        amount: parsedAmount,
        description: description.trim(),
        category: isIncome ? undefined : category,
        isIncome,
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
      setToastMessage(isEditing ? 'Entry updated!' : 'Entry added!');
      setToastVisible(true);
      if (addAnother) {
        setHistory(updated.entries);
        setAmount('');
        setDescription('');
        setCategory('Other');
        setCategoryPicked(false);
        setEvery('');
        saving.current = false;
        amountInput.current?.focus();
        return;
      }
      setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/')), 700);
    } catch (error) {
      saving.current = false;
      showError('Failed to save entry');
      console.error('Save entry error:', error);
    }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  return (
    <View style={styles.screen}>
      <SuccessToast visible={toastVisible} message={toastMessage} isError={toastIsError} onHide={() => setToastVisible(false)} />
      <Header title={isEditing ? 'Edit entry' : 'Add entry'} back="close" />
      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.typeContainer} role="radiogroup" aria-label="Entry type">
          <TouchableOpacity
            role="radio"
            aria-checked={!isIncome}
            style={[styles.typeButton, !isIncome && styles.typeButtonActive]}
            onPress={() => setIsIncome(false)}
          >
            <Text style={[
              styles.typeButtonText,
              !isIncome && styles.typeButtonTextActive
            ]}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            role="radio"
            aria-checked={isIncome}
            style={[styles.typeButton, isIncome && styles.typeButtonActive]}
            onPress={() => setIsIncome(true)}
          >
            <Text style={[
              styles.typeButtonText,
              isIncome && styles.typeButtonTextActive
            ]}>Income</Text>
          </TouchableOpacity>
        </View>

        {usual.length > 0 && (
          <>
            <Text style={styles.label}>Tap to fill in</Text>
            <Chips label="Fill in from past entries" options={usualNames} value={description} onChange={fillFrom} />
          </>
        )}

        <Text style={styles.label}>Amount</Text>
        <TextInput
          ref={amountInput}
          autoFocus={!isEditing}
          placeholder="₹0"
          placeholderTextColor={Colors.secondary}
          keyboardType="decimal-pad"
          maxLength={15}
          value={amount}
          onChangeText={setAmount}
          style={styles.amount}
          accessibilityLabel="Entry amount"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="What was it for?"
          placeholderTextColor={Colors.secondary}
          value={description}
          onChangeText={describe}
          style={styles.input}
          accessibilityLabel="Entry description"
        />

        {!isIncome && (
          <>
            <Text style={styles.label}>{!categoryPicked && category !== 'Other' ? 'Category, chosen for you' : 'Category'}</Text>
            <Chips label="Category" options={CATEGORIES} value={category} onChange={pickCategory} />
          </>
        )}

        <Text style={styles.label}>Date</Text>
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
            style={StyleSheet.flatten([styles.dateButton, styles.dateText, styles.webDate])}
          />
        ) : (
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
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

        {!isEditing && (
          <>
            <Text style={styles.label}>Repeat</Text>
            <Chips
              label="Repeat"
              options={Object.keys(REPEATS)}
              value={Object.keys(REPEATS).find((name) => REPEATS[name] === every)}
              onChange={(name) => setEvery(REPEATS[name])}
            />
          </>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            role="button"
            style={CommonStyles.button}
            onPress={() => handleSave(false)}
          >
            <Text style={CommonStyles.buttonText}>{isEditing ? 'Update' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
        {!isEditing && (
          <TouchableOpacity role="button" style={styles.anotherButton} onPress={() => handleSave(true)}>
            <Text style={styles.anotherText}>Save and add another</Text>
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
    padding: 20,
    paddingBottom: 40,
  },
  amount: {
    marginBottom: 16,
    paddingVertical: 4,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    fontSize: 36,
    fontWeight: '700',
    color: Colors.text,
  },
  typeContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 4,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 20,
  },
  typeButtonActive: {
    backgroundColor: Colors.accent,
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: Colors.background,
  },
  input: {
    ...CommonStyles.input,
  },
  label: {
    ...CommonStyles.label,
  },
  dateButton: {
    ...CommonStyles.input,
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 16,
    color: Colors.text,
  },
  webDate: {
    fontFamily: 'system-ui',
    borderStyle: 'solid',
  },
  buttonContainer: {
    marginTop: 8,
  },
  anotherButton: {
    minHeight: 48,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anotherText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.accent,
  },
});
