import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import Colors from '../constants/Colors';

export default function Bars({ values, active, height, gap, color, activeColor, labels, onPress, label }) {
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
                height: Math.max((value / highest) * height, 3),
                borderRadius: 3,
                backgroundColor: index === active ? activeColor : color,
              }}
            />
          </View>
          {labels && <Text style={[styles.label, index === active && styles.labelActive]}>{labels[index].short}</Text>}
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
    fontSize: 13,
    textAlign: 'center',
    color: Colors.secondary,
  },
  labelActive: {
    fontWeight: '700',
    color: Colors.text,
  },
});
