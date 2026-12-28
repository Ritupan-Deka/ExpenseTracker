import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';

const tab = (title, icon) => ({
  title,
  tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? icon : `${icon}-outline`} size={24} color={color} />,
});

export default function TabLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.secondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: { height: 72 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 17, fontWeight: '600' },
        sceneStyle: { backgroundColor: Colors.background },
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
              <TouchableOpacity role="button" aria-label="Add entry" style={styles.add} onPress={() => router.push('/add-entry')}>
                <Ionicons name="add" size={32} color={Colors.text} />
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
    width: 60,
    height: 60,
    marginTop: -26,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.highlight,
  },
});
