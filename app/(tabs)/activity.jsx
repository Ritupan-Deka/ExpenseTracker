import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, SectionList, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Chips from '../../components/Chips';
import ConfirmDialog from '../../components/ConfirmDialog';
import Header from '../../components/Header';
import SuccessToast from '../../components/SuccessToast';
import SwipeableEntryRow from '../../components/SwipeableEntryRow';
import { updateData } from '../../lib/storage';
import { dayLabel, filterEntries, formatMoney, groupByDay, monthName } from '../../lib/summary';
import { useTheme } from '../../lib/themeContext';
import { useData } from '../../lib/useData';

const TYPES = ['All', 'Expense', 'Income', 'Splits', 'Transfers'];

export default function ActivityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  const { entries, loading, failed, reload } = useData();
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  useEffect(() => {
    if (typeof params.month === 'string') setMonth(params.month);
    if (typeof params.search === 'string') setSearch(params.search);
    if (TYPES.includes(params.type)) setType(params.type);
  }, [params.month, params.search, params.type]);

  const confirmDelete = async () => {
    const id = pendingDelete?.id;
    setPendingDelete(null);
    if (!id) return;
    try {
      await updateData((data) => ({ ...data, entries: data.entries.filter((e) => e.id !== id) }));
      await reload();
      setToast({ visible: true, message: 'Entry deleted', isError: false });
    } catch (error) {
      setToast({ visible: true, message: 'Failed to delete entry', isError: true });
      console.error('Delete entry error:', error);
    }
  };

  const sections = groupByDay(filterEntries(entries, { month, type, search }));

  let emptyText = 'No entries yet. Tap + to add your first one.';
  if (loading) emptyText = 'Loading...';
  else if (failed) emptyText = 'Your saved entries could not be read. Nothing has been changed.';
  else if (entries.length) emptyText = 'Nothing matches. Try another word or choose All.';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SuccessToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <ConfirmDialog
        visible={!!pendingDelete}
        message={pendingDelete ? `Delete "${pendingDelete.description}"?` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      <Header title="Activity">
        <View style={[styles.searchWrap, { backgroundColor: theme.isDark ? theme.surface : '#FFFFFF' }]}>
          <Ionicons name="search" size={18} color={theme.secondary} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by name or category"
            placeholderTextColor={theme.secondary}
            value={search}
            onChangeText={setSearch}
            style={[styles.search, { color: theme.text }]}
            accessibilityLabel="Search entries"
          />
          {search.length > 0 && (
            <TouchableOpacity
              role="button"
              aria-label="Clear search"
              style={styles.clearButton}
              onPress={() => setSearch('')}
            >
              <Ionicons name="close-circle" size={20} color={theme.secondary} />
            </TouchableOpacity>
          )}
        </View>
      </Header>
      <SectionList
        showsVerticalScrollIndicator={false}
        sections={sections}
        initialNumToRender={20}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.filter}>
            <Chips label="Show" options={TYPES} value={type} onChange={setType} />
            {month !== '' && (
              <TouchableOpacity
                role="button"
                aria-label={`Remove ${monthName(month)} filter`}
                style={[styles.monthPill, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                onPress={() => setMonth('')}
              >
                <Text style={[styles.monthPillText, { color: theme.accent }]}>
                  {monthName(month)} {month.slice(0, 4)}
                </Text>
                <Ionicons name="close" size={16} color={theme.accent} />
              </TouchableOpacity>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.day, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.dayText, { color: theme.text }]}>{dayLabel(section.day)}</Text>
            {section.spent > 0 && (
              <Text style={[styles.dayTotal, { color: theme.secondary }]}>
                {formatMoney(section.spent)}
              </Text>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <View style={[styles.rowWrap, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
            <SwipeableEntryRow
              entry={item}
              onEdit={(entry) => router.push({ pathname: '/add-entry', params: { entryId: entry.id } })}
              onDelete={(entry) => setPendingDelete(entry)}
            />
          </View>
        )}
        ListEmptyComponent={<Text style={[styles.emptyText, { color: theme.secondary }]}>{emptyText}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
    borderRadius: 14,
  },
  searchIcon: {
    marginLeft: 14,
  },
  search: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    fontSize: 15,
  },
  clearButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filter: {
    paddingTop: 14,
    paddingHorizontal: 16,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  monthPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  day: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dayTotal: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  rowWrap: {
    borderBottomWidth: 1,
  },
  emptyText: {
    padding: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
