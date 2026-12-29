import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/themeContext';

export default function Header({ title, back, right, children }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: theme.header }]}>
      <View style={styles.row}>
        {back && (
          <TouchableOpacity
            role="button"
            aria-label={back === 'close' ? 'Close' : 'Back'}
            style={styles.back}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          >
            <Ionicons name={back} size={24} color={theme.headerText} />
          </TouchableOpacity>
        )}
        <Text role="heading" numberOfLines={1} style={[styles.title, { color: theme.headerText }]}>
          {title}
        </Text>
        {right}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 6,
  },
  back: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
});
