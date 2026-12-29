import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../lib/themeContext';
import { formatMoney, parseAmount } from '../lib/summary';

export default function Budget({ budget, spent, onSave, onError }) {
  const { theme } = useTheme();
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
          placeholderTextColor={theme.secondary}
          keyboardType="decimal-pad"
          maxLength={15}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          style={[
            styles.input,
            { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
          ]}
          accessibilityLabel="Monthly budget"
        />
        <TouchableOpacity role="button" style={styles.textButton} onPress={save}>
          <Text style={[styles.textButtonText, { color: theme.accent }]}>Save</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!budget) {
    return (
      <TouchableOpacity role="button" style={styles.textButton} onPress={startEditing}>
        <Text style={[styles.textButtonText, { color: theme.accent }]}>Set a monthly budget</Text>
      </TouchableOpacity>
    );
  }

  const ratio = Math.min(spent / budget, 1);

  return (
    <View style={styles.budget}>
      <View style={styles.row}>
        <Text style={[styles.text, { color: left < 0 ? theme.error : theme.text }]}>
          {formatMoney(Math.abs(left))} {left < 0 ? 'over' : 'left of'} {formatMoney(budget)}
        </Text>
        <TouchableOpacity role="button" style={styles.textButton} onPress={startEditing}>
          <Text style={[styles.textButtonText, { color: theme.accent }]}>Change</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.track, { backgroundColor: theme.surfaceAlt }]}>
        <View
          style={[
            styles.bar,
            { width: `${ratio * 100}%`, backgroundColor: left < 0 ? theme.error : theme.accent },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  budget: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    fontSize: 16,
  },
  text: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  textButton: {
    minHeight: 40,
    justifyContent: 'center',
  },
  textButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 6,
  },
  bar: {
    height: 8,
    borderRadius: 4,
  },
});
