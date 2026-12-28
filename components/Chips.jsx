import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Colors from '../constants/Colors';

export default function Chips({ label, options, value, onChange }) {
  return (
    <View style={styles.row} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          role="radio"
          aria-checked={option === value}
          style={[styles.chip, option === value && styles.chipActive]}
          onPress={() => onChange(option)}
        >
          <Text numberOfLines={1} style={[styles.text, option === value && styles.textActive]}>{option}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    minHeight: 44,
    maxWidth: '100%',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  text: {
    fontSize: 15,
    color: Colors.text,
  },
  textActive: {
    color: Colors.background,
    fontWeight: '600',
  },
});
