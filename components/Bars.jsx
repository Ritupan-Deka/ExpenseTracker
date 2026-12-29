import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useTheme } from '../lib/themeContext';

export default function Bars({ values, active, height, gap, color, activeColor, labels, onPress, label }) {
  const { theme } = useTheme();
  const highest = Math.max(...values, 1);

  return (
    <View style={[styles.row, { gap }]} role={onPress ? undefined : 'img'} aria-label={label}>
      {values.map((value, index) => (
        <Pressable
          key={index}
          disabled={!onPress}
          role={onPress ? 'button' : undefined}
          aria-label={onPress ? labels[index].full : undefined}
          style={styles.slot}
          onPress={() => onPress(index)}
        >
          <View style={[styles.track, { height }]}>
            <View
              style={{
                height: Math.max((value / highest) * height, 4),
                borderRadius: 4,
                backgroundColor: index === active ? activeColor : color,
              }}
            />
          </View>
          {labels && (
            <Text
              style={[
                styles.label,
                { color: index === active ? theme.text : theme.secondary },
                index === active && styles.labelActive,
              ]}
            >
              {labels[index].short}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  slot: {
    flex: 1,
  },
  track: {
    justifyContent: 'flex-end',
  },
  label: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  labelActive: {
    fontWeight: '700',
  },
});
