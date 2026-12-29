import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, PanResponder, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EntryRow from './EntryRow';
import { useTheme } from '../lib/themeContext';

const ACTION_WIDTH = 136;

export default function SwipeableEntryRow({ entry, onEdit, onDelete }) {
  const { theme } = useTheme();
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);

  const animateTo = (toValue) => {
    isOpen.current = toValue < 0;
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
      onPanResponderMove: (_, gesture) => {
        const base = isOpen.current ? -ACTION_WIDTH : 0;
        const next = Math.max(-ACTION_WIDTH, Math.min(0, base + gesture.dx));
        translateX.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        const shouldOpen = isOpen.current ? gesture.dx < 30 : gesture.dx < -45;
        animateTo(shouldOpen ? -ACTION_WIDTH : 0);
      },
      onPanResponderTerminate: () => {
        animateTo(isOpen.current ? -ACTION_WIDTH : 0);
      },
    })
  ).current;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <View style={styles.actions}>
        <TouchableOpacity
          role="button"
          aria-label={`Edit ${entry.description}`}
          style={[styles.actionBtn, { backgroundColor: theme.accent }]}
          onPress={() => {
            animateTo(0);
            onEdit(entry);
          }}
        >
          <Ionicons name="create-outline" size={18} color={theme.onAccent} />
          <Text style={[styles.actionText, { color: theme.onAccent }]}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          role="button"
          aria-label={`Delete ${entry.description}`}
          style={[styles.actionBtn, { backgroundColor: theme.error }]}
          onPress={() => {
            animateTo(0);
            onDelete(entry);
          }}
        >
          <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
          <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Delete</Text>
        </TouchableOpacity>
      </View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.foreground,
          { backgroundColor: theme.surface, transform: [{ translateX }] },
        ]}
      >
        <EntryRow entry={entry} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  actions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '700',
  },
  foreground: {
    width: '100%',
  },
});
