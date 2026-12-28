import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/Colors';
import { monthName, shiftMonth, toDateInput } from '../lib/summary';

export default function MonthSwitch({ month, onChange }) {
  const isLatest = month >= toDateInput(new Date()).slice(0, 7);
  return (
    <View style={styles.row}>
      <TouchableOpacity role="button" aria-label="Previous month" style={styles.button} onPress={() => onChange(shiftMonth(month, -1))}>
        <Ionicons name="chevron-back" size={22} color={Colors.background} />
      </TouchableOpacity>
      <Text style={styles.text}>{monthName(month)} {month.slice(0, 4)}</Text>
      <TouchableOpacity
        role="button"
        aria-label="Next month"
        disabled={isLatest}
        style={[styles.button, isLatest && styles.disabled]}
        onPress={() => onChange(shiftMonth(month, 1))}
      >
        <Ionicons name="chevron-forward" size={22} color={Colors.background} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -10,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  text: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.background,
  },
});
