import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Colors from '../constants/Colors';
import CommonStyles from '../constants/CommonStyles';
import { formatMoney, parseAmount } from '../lib/summary';

export default function Budget({ budget, spent, onSave, onError }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const left = budget - spent;

  const startEditing = () => {
    setText(budget ? String(budget) : '');
    setEditing(true);
  };

  const save = () => {
    const amount = text.trim() ? parseAmount(text) : 0;
    if (amount === null) {
      onError('Enter a budget like 20000');
      return;
    }
    setEditing(false);
    onSave(amount);
  };

  if (editing) {
    return (
      <View style={styles.row}>
        <TextInput
          autoFocus
          placeholder="Monthly budget, blank for none"
          placeholderTextColor={Colors.secondary}
          keyboardType="decimal-pad"
          maxLength={15}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          style={styles.input}
          accessibilityLabel="Monthly budget"
        />
        <TouchableOpacity role="button" style={styles.textButton} onPress={save}>
          <Text style={styles.textButtonText}>Set budget</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!budget) {
    return (
      <TouchableOpacity role="button" style={styles.textButton} onPress={startEditing}>
        <Text style={styles.textButtonText}>Set a monthly budget</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.budget}>
      <View style={styles.row}>
        <Text style={[styles.text, left < 0 && styles.over]}>
          {formatMoney(Math.abs(left))} {left < 0 ? 'over' : 'left of'} {formatMoney(budget)}
        </Text>
        <TouchableOpacity role="button" style={styles.textButton} onPress={startEditing}>
          <Text style={styles.textButtonText}>Change budget</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, left < 0 && styles.barOver, { width: `${Math.min(spent / budget, 1) * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  budget: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  input: {
    ...CommonStyles.input,
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  text: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  over: {
    color: Colors.error,
  },
  textButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.accent,
  },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: Colors.border,
  },
  bar: {
    height: 10,
    backgroundColor: Colors.accent,
  },
  barOver: {
    backgroundColor: Colors.error,
  },
});
