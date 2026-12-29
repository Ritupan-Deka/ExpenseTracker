import React, { useEffect } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/themeContext';

export default function SuccessToast({ visible, message, isError, onHide }) {
  const { theme } = useTheme();
  const color = isError ? theme.error : theme.success;
  const bg = isError ? theme.errorSoft : theme.successSoft;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setTimeout(() => {
          Animated.timing(opacity, {
            toValue: 0,
            duration: 220,
            useNativeDriver: true,
          }).start(onHide);
        }, 1500);
      });
    }
  }, [visible, opacity, onHide]);

  if (!visible) return null;

  return (
    <Animated.View
      role="alert"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { opacity, backgroundColor: bg, borderColor: color }]}
    >
      <Ionicons name={isError ? 'alert-circle' : 'checkmark-circle'} size={22} color={color} />
      <Text style={[styles.text, { color }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 72,
    maxWidth: '92%',
    alignSelf: 'center',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    zIndex: 1000,
  },
  text: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
