import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTheme } from '../lib/themeContext';

export default function Chips({ label, options, value, onChange }) {
  const { theme } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      role="radiogroup"
      aria-label={label}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <TouchableOpacity
            key={option}
            role="radio"
            aria-checked={selected}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? theme.accent : theme.surface,
                borderColor: selected ? theme.accent : theme.border,
              },
            ]}
            onPress={() => onChange(option)}
          >
            <Text style={[styles.text, { color: selected ? theme.onAccent : theme.text }]}>
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
  },
});
