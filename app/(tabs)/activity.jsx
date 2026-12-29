import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, SectionList, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import CommonStyles from '../../constants/CommonStyles';
import Chips from '../../components/Chips';
import EntryRow from '../../components/EntryRow';
import Header from '../../components/Header';
import { dayLabel, filterEntries, formatMoney, groupByDay, monthName } from '../../lib/summary';
import { useData } from '../../lib/useData';

export default function ActivityScreen() {
  const params = useLocalSearchParams();
  const { entries, loading, failed } = useData();
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');

  useEffect(() => {
    if (typeof params.month === 'string') setMonth(params.month);
    if (typeof params.search === 'string') setSearch(params.search);
    if (params.type === 'All' || params.type === 'Expense' || params.type === 'Income') setType(params.type);
  }, [params.month, params.search, params.type]);

  const sections = groupByDay(filterEntries(entries, { month, type, search }));

  let emptyText = 'No entries yet. Tap + to add your first one.';
  if (loading) emptyText = 'Loading...';
  else if (failed) emptyText = 'Your saved entries could not be read. Nothing has been changed.';
  else if (entries.length) emptyText = 'Nothing matches. Try another word or choose All.';

  return (
    <View style={styles.screen}>
      <Header title="Activity">
        <View style={styles.searchWrap}>
          <TextInput
            placeholder="Search by name or category"
            placeholderTextColor={Colors.secondary}
            value={search}
            onChangeText={setSearch}
            style={styles.search}
            accessibilityLabel="Search entries"
          />
          {search.length > 0 && (
            <TouchableOpacity
              role="button"
              aria-label="Clear search"
              style={styles.clearButton}
              onPress={() => setSearch('')}
            >
              <Ionicons name="close-circle" size={20} color={Colors.secondary} />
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
            <Chips label="Show" options={['All', 'Expense', 'Income']} value={type} onChange={setType} />
            {month !== '' && (
              <TouchableOpacity
                role="button"
                aria-label={`Remove ${monthName(month)} filter`}
                style={styles.monthPill}
                onPress={() => setMonth('')}
              >
                <Text style={styles.monthPillText}>{monthName(month)} {month.slice(0, 4)}</Text>
                <Ionicons name="close" size={16} color={Colors.accent} />
              </TouchableOpacity>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.day}>
            <Text style={styles.dayText}>{dayLabel(section.day)}</Text>
            {section.spent > 0 && <Text style={styles.dayTotal}>{formatMoney(section.spent)}</Text>}
          </View>
        )}
        renderItem={({ item }) => <EntryRow entry={item} />}
        ListEmptyComponent={<Text style={CommonStyles.emptyText}>{emptyText}</Text>}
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
    borderRadius: 23,
    backgroundColor: Colors.background,
  },
  search: {
    flex: 1,
    minHeight: 46,
    paddingLeft: 16,
    paddingRight: 8,
    fontSize: 16,
    color: Colors.text,
  },
  clearButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filter: {
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  monthPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.accent,
  },
  day: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  dayTotal: {
    fontSize: 14,
    color: Colors.secondary,
  },
});
