import React, { useState } from 'react';
import { View, Text, TextInput, SectionList, StyleSheet } from 'react-native';
import Colors from '../../constants/Colors';
import CommonStyles from '../../constants/CommonStyles';
import Chips from '../../components/Chips';
import EntryRow from '../../components/EntryRow';
import Header from '../../components/Header';
import { dayLabel, filterEntries, formatMoney, groupByDay } from '../../lib/summary';
import { useData } from '../../lib/useData';

export default function ActivityScreen() {
  const { entries, loading, failed } = useData();
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const sections = groupByDay(filterEntries(entries, { month: '', type, search }));

  let emptyText = 'No entries yet. Tap + to add your first one.';
  if (loading) emptyText = 'Loading...';
  else if (failed) emptyText = 'Your saved entries could not be read. Nothing has been changed.';
  else if (entries.length) emptyText = 'Nothing matches. Try another word or choose All.';

  return (
    <View style={styles.screen}>
      <Header title="Activity">
        <TextInput
          placeholder="Search by name or category"
          placeholderTextColor={Colors.secondary}
          value={search}
          onChangeText={setSearch}
          style={styles.search}
          accessibilityLabel="Search entries"
        />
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
  search: {
    minHeight: 46,
    marginTop: 4,
    marginBottom: 4,
    paddingHorizontal: 16,
    borderRadius: 23,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.background,
  },
  filter: {
    paddingTop: 16,
    paddingHorizontal: 20,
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
