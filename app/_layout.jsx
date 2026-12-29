import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '../lib/themeContext';

export const unstable_settings = { initialRouteName: '(tabs)' };

function RootNavigator() {
  const { theme } = useTheme();
  return (
    <View style={[styles.page, { backgroundColor: theme.isDark ? '#07080B' : '#E9E8E2' }]}>
      <View style={[styles.app, { backgroundColor: theme.background }]}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-entry" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      </View>
    </View>
  );
}

export default function Layout() {
  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
  },
  app: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    overflow: 'hidden',
  },
});
