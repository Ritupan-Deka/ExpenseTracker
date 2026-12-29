import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/themeContext';

const tab = (title, icon) => ({
  title,
  tabBarIcon: ({ focused, color }) => (
    <Ionicons name={focused ? icon : `${icon}-outline`} size={22} color={color} />
  ),
});

export default function TabLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.secondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
        sceneStyle: { backgroundColor: theme.background },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="activity" options={tab('Activity', 'list')} />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add',
          tabBarButton: () => (
            <View style={styles.addSlot}>
              <TouchableOpacity
                role="button"
                aria-label="Add entry"
                style={[styles.add, { backgroundColor: theme.accent, borderColor: theme.background }]}
                onPress={() => router.push('/add-entry')}
              >
                <Ionicons name="add" size={28} color={theme.onAccent} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <Tabs.Screen name="reports" options={tab('Reports', 'bar-chart')} />
      <Tabs.Screen name="more" options={tab('More', 'grid')} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addSlot: {
    flex: 1,
    alignItems: 'center',
  },
  add: {
    width: 56,
    height: 56,
    marginTop: -22,
    borderRadius: 28,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
