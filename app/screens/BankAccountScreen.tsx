import React, { useState, useEffect, Platform } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = {
  navigation: any;
  route: { params?: { onSuccess?: () => void } };
};

export default function BankAccountScreen({ navigation, route }: Props) {
  const [banks, setBanks] = useState<any[]>([]);
  const [selectedBank, setSelectedBank] = useState<any>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [resolvedName, setResolvedName] = useState('');
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [existing, setExisting] = useState<any>(null);

  useEffect(() => {
    loadBanks();
    loadExisting();
  }, []);

  const loadBanks = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.get<any>('/bank-accounts/banks', token || undefined);
      setBanks(data.banks || []);
    } catch { }
  };

  const loadExisting = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.get<any>('/bank-accounts/me', token || undefined);
      if (data.account) setExisting(data.account);
    } catch { }
  };

  const resolveAccount = async () => {
    if (!selectedBank || accountNumber.length < 10) {
      Alert.alert('Error', 'Select a bank and enter a valid 10-digit account number');
      return;
    }
    setResolving(true);
    setResolvedName('');
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.post<any>('/bank-accounts/resolve', {
        accountNumber, bankCode: selectedBank.code
      }, token || undefined);
      setResolvedName(data.accountName);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Could not verify account. Check details and try again.');
    } finally {
      setResolving(false);
    }
  };

  const saveAccount = async () => {
    if (!resolvedName) { Alert.alert('Error', 'Please verify your account first'); return; }
    setSaving(true);
    try {
      const token = await storage.getItem('sessionToken');
      await api.post('/bank-accounts', {
        accountNumber,
        bankCode: selectedBank.code,
        bankName: selectedBank.name,
        accountName: resolvedName,
      }, token || undefined);
      Alert.alert('Bank Account Saved', 'Your bank account has been verified and saved.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save bank account');
    } finally {
      setSaving(false);
    }
  };

  const filteredBanks = banks.filter(b =>
    b.name.toLowerCase().includes(bankSearch.toLowerCase())
  );

  if (existing) {
    return (
      <View style={styles.container}>
        <View style={styles.existingCard}>
          <Text style={styles.existingIcon}>🏦</Text>
          <Text style={styles.existingTitle}>Bank Account Registered</Text>
          <Text style={styles.existingBank}>{existing.bank_name}</Text>
          <Text style={styles.existingAccount}>{existing.account_number}</Text>
          <Text style={styles.existingName}>{existing.account_name}</Text>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Verified</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.changeButton} onPress={() => setExisting(null)}>
          <Text style={styles.changeButtonText}>Change Bank Account</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.subtitle}>
        Your bank account is required to receive deal payouts. We verify it via Flutterwave.
      </Text>

      {/* Bank Selector */}
      <Text style={styles.label}>Bank Name</Text>
      <TouchableOpacity style={styles.bankSelector} onPress={() => setShowBankPicker(!showBankPicker)}>
        <Text style={[styles.bankSelectorText, !selectedBank && styles.placeholder]}>
          {selectedBank ? selectedBank.name : 'Select your bank'}
        </Text>
        <Text style={styles.chevron}>{showBankPicker ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {showBankPicker && (
        <View style={styles.bankDropdown}>
          <TextInput
            style={styles.bankSearch}
            placeholder="Search bank..."
            value={bankSearch}
            onChangeText={setBankSearch}
            placeholderTextColor={colors.text.secondary}
          />
          <ScrollView style={styles.bankList} nestedScrollEnabled>
            {filteredBanks.map(bank => (
              <TouchableOpacity
                key={bank.code}
                style={styles.bankItem}
                onPress={() => { setSelectedBank(bank); setShowBankPicker(false); setBankSearch(''); setResolvedName(''); }}
              >
                <Text style={styles.bankItemText}>{bank.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Account Number */}
      <Text style={styles.label}>Account Number</Text>
      <View style={styles.accountRow}>
        <TextInput
          style={styles.accountInput}
          placeholder="10-digit account number"
          value={accountNumber}
          onChangeText={t => { setAccountNumber(t); setResolvedName(''); }}
          keyboardType="numeric"
          maxLength={10}
          placeholderTextColor={colors.text.secondary}
        />
        <TouchableOpacity
          style={[styles.verifyButton, (resolving || !selectedBank || accountNumber.length < 10) && styles.verifyButtonDisabled]}
          onPress={resolveAccount}
          disabled={resolving || !selectedBank || accountNumber.length < 10}
        >
          {resolving ? <ActivityIndicator size="small" color={colors.surface} /> : <Text style={styles.verifyButtonText}>Verify</Text>}
        </TouchableOpacity>
      </View>

      {/* Resolved Name */}
      {resolvedName ? (
        <View style={styles.resolvedBox}>
          <Text style={styles.resolvedIcon}>✓</Text>
          <View>
            <Text style={styles.resolvedLabel}>Account Name</Text>
            <Text style={styles.resolvedName}>{resolvedName}</Text>
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.saveButton, (!resolvedName || saving) && styles.saveButtonDisabled]}
        onPress={saveAccount}
        disabled={!resolvedName || saving}
      >
        {saving ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.saveButtonText}>Save Bank Account</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  subtitle: { fontSize: 14, color: colors.text.secondary, lineHeight: 20, marginBottom: spacing.xl },
  label: { fontSize: 14, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm, marginTop: spacing.lg },
  bankSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, padding: spacing.md, backgroundColor: colors.surface },
  bankSelectorText: { fontSize: 15, color: colors.text.primary, flex: 1 },
  placeholder: { color: colors.text.secondary },
  chevron: { fontSize: 12, color: colors.text.secondary },
  bankDropdown: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, backgroundColor: colors.surface, marginTop: 4, maxHeight: 250 },
  bankSearch: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, fontSize: 14, color: colors.text.primary },
  bankList: { maxHeight: 200 },
  bankItem: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  bankItemText: { fontSize: 14, color: colors.text.primary },
  accountRow: { flexDirection: 'row', gap: spacing.sm },
  accountInput: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, padding: spacing.md, fontSize: 15, color: colors.text.primary, backgroundColor: colors.surface },
  verifyButton: { backgroundColor: colors.primary, paddingHorizontal: spacing.lg, borderRadius: borderRadius.sm, justifyContent: 'center', alignItems: 'center' },
  verifyButtonDisabled: { backgroundColor: colors.gray[400] },
  verifyButtonText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  resolvedBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accent + '15', borderRadius: borderRadius.sm, padding: spacing.md, marginTop: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.accent },
  resolvedIcon: { fontSize: 20, color: colors.accent },
  resolvedLabel: { fontSize: 12, color: colors.text.secondary },
  resolvedName: { fontSize: 15, fontWeight: '700', color: colors.text.primary },
  saveButton: { backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center', marginTop: spacing.xl },
  saveButtonDisabled: { backgroundColor: colors.gray[400] },
  saveButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  existingCard: { margin: spacing.xl, backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.xxxl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  existingIcon: { fontSize: 48, marginBottom: spacing.md },
  existingTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.sm },
  existingBank: { fontSize: 16, fontWeight: '600', color: colors.primary, marginBottom: spacing.xs },
  existingAccount: { fontSize: 15, color: colors.text.secondary, marginBottom: spacing.xs },
  existingName: { fontSize: 15, color: colors.text.primary, fontWeight: '600', marginBottom: spacing.md },
  verifiedBadge: { backgroundColor: colors.accent + '20', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: borderRadius.xl, borderWidth: 1, borderColor: colors.accent },
  verifiedText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  changeButton: { marginHorizontal: spacing.xl, paddingVertical: spacing.md, alignItems: 'center' },
  changeButtonText: { color: colors.text.secondary, fontSize: 14, textDecorationLine: 'underline' },
});
