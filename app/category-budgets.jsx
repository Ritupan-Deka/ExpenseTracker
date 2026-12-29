import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { CategoryIcon } from '../components/EntryRow';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { saveCategoryBudgets } from '../lib/storage';
import { CATEGORIES, parseAmount } from '../lib/summary';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function CategoryBudgetsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { categoryBudgets = {}, reload } = useData();
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  useEffect(() => {
    const initial = {};
    for (const cat of CATEGORIES) {
      initial[cat] = categoryBudgets[cat] ? String(categoryBudgets[cat]) : '';
    }
    setDraft(initial);
  }, [categoryBudgets]);

  const handleSave = async () => {
    const next = {};
    for (const cat of CATEGORIES) {
      const raw = (draft[cat] || '').trim();
      if (!raw) continue;
      const parsed = parseAmount(raw);
      if (!parsed) {
        setToast({ visible: true, message: `Invalid amount for ${cat}`, isError: true });
        return;
      }
      next[cat] = parsed;
    }
    try {
      await saveCategoryBudgets(next);
      await reload();
      setToast({ visible: true, message: 'Category caps saved!', isError: false });
      setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/more')), 600);
    } catch (error) {
      setToast({ visible: true, message: 'Failed to save category caps', isError: true });
      console.error('Save category budgets error:', error);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <Header title="Category caps" back="chevron-back" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.help, { color: theme.secondary }]}>
          Set optional monthly soft caps for categories where spending creeps up. Leave blank for no limit.
        </Text>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {CATEGORIES.map((cat, idx) => (
            <View
              key={cat}
              style={[styles.row, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
            >
              <CategoryIcon entry={{ category: cat }} />
              <Text style={[styles.label, { color: theme.text }]}>{cat}</Text>
              <TextInput
                placeholder="No cap"
                placeholderTextColor={theme.secondary}
                keyboardType="decimal-pad"
                maxLength={12}
                value={draft[cat] || ''}
                onChangeText={(text) => setDraft((prev) => ({ ...prev, [cat]: text }))}
                style={[
                  styles.input,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                ]}
                accessibilityLabel={`${cat} monthly cap`}
              />
            </View>
          ))}
        </View>
        <TouchableOpacity
          role="button"
          style={[styles.saveBtn, { backgroundColor: theme.accent }]}
          onPress={handleSave}
        >
          <Text style={[styles.saveText, { color: theme.onAccent }]}>Save caps</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  help: {
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  input: {
    width: 116,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  saveBtn: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
