import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ConfirmDialog from '../components/ConfirmDialog';
import Header from '../components/Header';
import SuccessToast from '../components/SuccessToast';
import { exportBackupJson, parseBackupJson } from '../lib/backup';
import { restoreBackup } from '../lib/storage';
import { useTheme } from '../lib/themeContext';
import { useData } from '../lib/useData';

export default function BackupScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { entries, repeats, budget, categoryBudgets, failed, reload } = useData();
  const [paste, setPaste] = useState('');
  const [pendingRestore, setPendingRestore] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  const handleExport = async () => {
    if (failed) {
      setToast({ visible: true, message: 'Could not read current data', isError: true });
      return;
    }
    try {
      await exportBackupJson({ entries, repeats, budget, categoryBudgets });
      setToast({ visible: true, message: 'Backup exported!', isError: false });
    } catch (error) {
      setToast({ visible: true, message: 'Failed to export backup', isError: true });
      console.error('Export backup error:', error);
    }
  };

  const handlePrepareRestore = () => {
    try {
      const parsed = parseBackupJson(paste);
      setPendingRestore(parsed);
    } catch (error) {
      setToast({ visible: true, message: error.message || 'Invalid JSON backup', isError: true });
    }
  };

  const confirmRestore = async () => {
    const data = pendingRestore;
    setPendingRestore(null);
    if (!data) return;
    try {
      await restoreBackup(data);
      await reload();
      setPaste('');
      setToast({ visible: true, message: `Restored ${data.entries.length} entries!`, isError: false });
      setTimeout(() => router.dismissTo('/'), 700);
    } catch (error) {
      setToast({ visible: true, message: 'Failed to restore backup', isError: true });
      console.error('Restore backup error:', error);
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
      <ConfirmDialog
        visible={!!pendingRestore}
        title="Replace current data?"
        confirmLabel="Restore"
        message={
          pendingRestore
            ? `This will replace your current data with ${pendingRestore.entries.length} entries and ${pendingRestore.repeats.length} repeating rules from the backup.`
            : ''
        }
        onConfirm={confirmRestore}
        onCancel={() => setPendingRestore(null)}
      />
      <Header title="Backup & restore" back="chevron-back" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Export full backup</Text>
          <Text style={[styles.help, { color: theme.secondary }]}>
            Saves all {entries.length} entries, {repeats.length} repeating rules, and budgets as JSON so you can move phones anytime.
          </Text>
          <TouchableOpacity
            role="button"
            style={[styles.button, { backgroundColor: theme.accent }]}
            onPress={handleExport}
          >
            <Ionicons name="download-outline" size={18} color={theme.onAccent} />
            <Text style={[styles.buttonText, { color: theme.onAccent }]}>Export JSON backup</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text role="heading" style={[styles.sectionTitle, { color: theme.text }]}>Restore from backup</Text>
          <Text style={[styles.help, { color: theme.secondary }]}>
            Paste the contents of a saved expensetracker-backup.json file below.
          </Text>
          <TextInput
            multiline
            placeholder='{"version": 1, "entries": [...]}'
            placeholderTextColor={theme.secondary}
            value={paste}
            onChangeText={setPaste}
            style={[styles.box, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text }]}
            accessibilityLabel="Backup JSON"
          />
          <TouchableOpacity
            role="button"
            disabled={!paste.trim()}
            style={[
              styles.button,
              { backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: theme.border },
              !paste.trim() && styles.disabled,
            ]}
            onPress={handlePrepareRestore}
          >
            <Ionicons name="refresh" size={18} color={theme.text} />
            <Text style={[styles.buttonText, { color: theme.text }]}>Validate & restore</Text>
          </TouchableOpacity>
        </View>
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
    gap: 16,
    paddingBottom: 40,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  help: {
    fontSize: 14,
    lineHeight: 20,
  },
  box: {
    minHeight: 130,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 13,
    lineHeight: 19,
    textAlignVertical: 'top',
  },
  button: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
});
