import React, { useState, useEffect, useCallback, Platform } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Share, Clipboard } from 'react-native';
import { useUser } from '../context/UserContext';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, borderRadius, spacing } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

const TIER_ICONS: Record<string, string> = { Gold: '🥇', Silver: '🥈', Bronze: '🥉', None: '—' };
const TIER_COLORS: Record<string, string> = {
  Gold: '#C9A84C', Silver: '#8E9BAE', Bronze: '#A0522D', None: colors.gray[400]
};
const ROLE_COLORS: Record<string, string> = {
  Agent: colors.primary, Buyer: colors.accent, Tenant: colors.warning,
  Seller: colors.secondary, Landlord: colors.error,
};
const DEAL_STATUS_LABELS: Record<string, string> = {
  INITIATED: 'Created', PENDING_PAYMENT: 'Awaiting Payment', FUNDED: 'Funded',
  CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled', DISPUTED: 'Disputed',
};
const DEAL_STATUS_COLORS: Record<string, string> = {
  COMPLETED: colors.accent, CANCELLED: colors.error, DISPUTED: colors.warning,
};

export default function ProfileScreen({ navigation }: { navigation: any }) {
  const { user, logout } = useUser();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [deals, setDeals] = useState<any[]>([]);
  const [dealsLoading, setDealsLoading] = useState(true);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralStats, setReferralStats] = useState<{ totalReferrals: number } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (user) { setName(user.name); setEmail(user.email || ''); }
    loadDeals();
    loadReferral();
  }, [user]);

  const loadReferral = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const [codeData, statsData] = await Promise.all([
        api.get<any>('/referrals/my-code', token),
        api.get<any>('/referrals/stats', token),
      ]);
      setReferralCode(codeData.referralCode);
      setReferralStats({ totalReferrals: statsData.totalReferrals });
    } catch {}
  }, []);

  const handleShareReferral = async () => {
    if (!referralCode) return;
    const msg = `Join Landfinder — Nigeria's trusted property platform! Use my referral code ${referralCode} when signing up. Download: https://landfinder.ng`;
    try {
      await Share.share({ message: msg });
    } catch {}
  };

  const handleCopyCode = () => {
    if (!referralCode) return;
    Clipboard.setString(referralCode);
    Alert.alert('Copied!', `Referral code ${referralCode} copied to clipboard.`);
  };

  const loadDeals = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await api.get<any>('/deals', token);
      setDeals(data.deals || []);
    } catch { /* no deals yet */ } finally {
      setDealsLoading(false);
    }
  }, []);

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Error', 'Name cannot be empty'); return; }
    setSaving(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      await api.patch('/users/me', { name: name.trim(), email: email.trim() || undefined }, token);
      setEditing(false);
      Alert.alert('Saved', 'Profile updated successfully');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          setLoggingOut(true);
          try { await logout(); } finally { setLoggingOut(false); }
        }
      }
    ]);
  };

  if (!user) {
    return <View style={styles.centered}><Text style={styles.errorText}>Not logged in</Text></View>;
  }

  const tier = user.verificationTier || 'None';
  const completedDeals = deals.filter(d => d.status === 'COMPLETED').length;
  const activeDeals = deals.filter(d => !['COMPLETED', 'CANCELLED'].includes(d.status)).length;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: ROLE_COLORS[user.role] || colors.gray[500] }]}>
            <Text style={styles.badgeText}>{user.role}</Text>
          </View>
          {tier !== 'None' && (
            <View style={[styles.badge, { backgroundColor: TIER_COLORS[tier] }]}>
              <Text style={styles.badgeText}>{TIER_ICONS[tier]} {tier}</Text>
            </View>
          )}
        </View>
        <Text style={styles.phone}>{user.phone}</Text>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{completedDeals}</Text>
          <Text style={styles.statLabel}>Completed Deals</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{activeDeals}</Text>
          <Text style={styles.statLabel}>Active Deals</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{tier === 'None' ? '—' : tier}</Text>
          <Text style={styles.statLabel}>Trust Tier</Text>
        </View>
      </View>

      {/* Profile Info */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile Information</Text>
          {!editing ? (
            <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.editActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setEditing(false); setName(user.name); setEmail(user.email || ''); }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, saving && styles.saveBtnDisabled]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color={colors.surface} /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          {editing ? (
            <TextInput style={styles.fieldInput} value={name} onChangeText={setName} placeholder="Your full name" placeholderTextColor={colors.text.light} />
          ) : (
            <Text style={styles.fieldValue}>{user.name}</Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Email Address</Text>
          {editing ? (
            <TextInput style={styles.fieldInput} value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={colors.text.light} keyboardType="email-address" autoCapitalize="none" />
          ) : (
            <Text style={styles.fieldValue}>{user.email || '—'}</Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <Text style={styles.fieldValue}>{user.phone} ✓</Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Role</Text>
          <Text style={styles.fieldValue}>{user.role}</Text>
        </View>
      </View>

      {/* Verification */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verification</Text>
        <View style={styles.verifyRow}>
          <View>
            <Text style={styles.fieldLabel}>Trust Tier</Text>
            <Text style={[styles.tierText, { color: TIER_COLORS[tier] }]}>
              {tier === 'None' ? 'Not verified' : `${TIER_ICONS[tier]} ${tier} Agent`}
            </Text>
          </View>
          {tier === 'None' ? (
            <TouchableOpacity style={styles.verifyBtn} onPress={() => navigation.navigate('KYCConsent')}>
              <Text style={styles.verifyBtnText}>Get Verified →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.viewStatusBtn} onPress={() => navigation.navigate('KYCStatus')}>
              <Text style={styles.viewStatusBtnText}>View Status</Text>
            </TouchableOpacity>
          )}
        </View>
        {tier === 'None' && (
          <Text style={styles.verifyHint}>
            Verify your identity to become a trusted agent and unlock more features.
          </Text>
        )}
        {tier === 'Bronze' && (
          <Text style={styles.verifyHint}>
            Complete 10 deals with a 4.5★ average rating to automatically upgrade to Gold.
          </Text>
        )}
      </View>

      {/* Deals History */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Deals History</Text>
          {deals.length > 0 && <Text style={styles.dealsCount}>{deals.length} total</Text>}
        </View>
        {dealsLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : deals.length === 0 ? (
          <Text style={styles.emptyText}>No deals yet</Text>
        ) : (
          deals.slice(0, 5).map(deal => (
            <TouchableOpacity
              key={deal.id}
              style={styles.dealRow}
              onPress={() => navigation.navigate('DealStatus', { dealId: deal.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.dealTitle}>{deal.properties?.title || 'Property'}</Text>
                <Text style={styles.dealMeta}>
                  {deal.deal_type === 'escrow' ? 'Fund Protection' : 'Standard'} · ₦{parseFloat(deal.amount).toLocaleString()}
                </Text>
              </View>
              <View style={[styles.dealStatusBadge, { backgroundColor: (DEAL_STATUS_COLORS[deal.status] || colors.primary) + '20' }]}>
                <Text style={[styles.dealStatusText, { color: DEAL_STATUS_COLORS[deal.status] || colors.primary }]}>
                  {DEAL_STATUS_LABELS[deal.status] || deal.status}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
        {deals.length > 5 && (
          <Text style={styles.moreDeals}>+{deals.length - 5} more deals</Text>
        )}
      </View>

      {/* Referral */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Refer & Earn</Text>
        <Text style={styles.verifyHint}>Share your referral code with friends. Every person who joins using your code counts toward your referral score.</Text>
        {referralCode ? (
          <View style={styles.referralBox}>
            <Text style={styles.referralCode}>{referralCode}</Text>
            <View style={styles.referralActions}>
              <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
                <Text style={styles.copyBtnText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.shareBtn} onPress={handleShareReferral}>
                <Text style={styles.shareBtnText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.md }} />
        )}
        {referralStats && referralStats.totalReferrals > 0 && (
          <Text style={styles.referralCount}>👥 {referralStats.totalReferrals} {referralStats.totalReferrals === 1 ? 'person' : 'people'} joined using your code
          </Text>
        )}
      </View>

      {/* Logout */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.logoutBtn, loggingOut && styles.logoutBtnDisabled]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut
            ? <ActivityIndicator color={colors.surface} />
            : <Text style={styles.logoutBtnText}>Logout</Text>
          }
        </TouchableOpacity>
      </View>

      <View style={{ height: spacing.xxxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: colors.error, fontSize: 16 },
  header: { backgroundColor: colors.primary, alignItems: 'center', paddingTop: 56, paddingBottom: spacing.xxxl, paddingHorizontal: spacing.xl },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.secondary, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.lg },
  avatarText: { color: colors.surface, fontSize: 32, fontWeight: '700' },
  name: { fontSize: 22, fontWeight: '700', color: colors.surface, marginBottom: spacing.md },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  badge: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: borderRadius.xl },
  badgeText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  phone: { fontSize: 14, color: colors.gray[300] },
  statsRow: { flexDirection: 'row', backgroundColor: colors.surface, paddingVertical: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.border },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text.primary, marginBottom: 4 },
  statLabel: { fontSize: 12, color: colors.text.secondary, textAlign: 'center' },
  statDivider: { width: 1, backgroundColor: colors.border },
  section: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text.primary },
  editBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  editBtnText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  editActions: { flexDirection: 'row', gap: spacing.sm },
  cancelBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm, borderWidth: 1, borderColor: colors.border },
  cancelBtnText: { color: colors.text.secondary, fontSize: 13, fontWeight: '600' },
  saveBtn: { backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  saveBtnDisabled: { backgroundColor: colors.gray[400] },
  saveBtnText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  field: { marginBottom: spacing.lg },
  fieldLabel: { fontSize: 12, color: colors.text.secondary, marginBottom: 4, fontWeight: '500' },
  fieldValue: { fontSize: 15, color: colors.text.primary },
  fieldInput: { fontSize: 15, color: colors.text.primary, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.background },
  verifyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  tierText: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  verifyBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  verifyBtnText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  viewStatusBtn: { borderWidth: 1, borderColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  viewStatusBtnText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  verifyHint: { fontSize: 13, color: colors.text.secondary, lineHeight: 18, marginTop: spacing.sm },
  dealsCount: { fontSize: 13, color: colors.text.secondary },
  dealRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  dealTitle: { fontSize: 14, fontWeight: '600', color: colors.text.primary, marginBottom: 2 },
  dealMeta: { fontSize: 12, color: colors.text.secondary },
  dealStatusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.sm },
  dealStatusText: { fontSize: 12, fontWeight: '700' },
  moreDeals: { fontSize: 13, color: colors.text.secondary, textAlign: 'center', paddingTop: spacing.md },
  emptyText: { fontSize: 14, color: colors.text.secondary, fontStyle: 'italic' },
  logoutBtn: { backgroundColor: colors.error, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  logoutBtnDisabled: { backgroundColor: colors.gray[400] },
  logoutBtnText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  referralBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primary + '10', borderRadius: borderRadius.md, padding: spacing.lg, marginTop: spacing.md, borderWidth: 1, borderColor: colors.primary + '30' },
  referralCode: { fontSize: 22, fontWeight: '800', color: colors.primary, letterSpacing: 2 },
  referralActions: { flexDirection: 'row', gap: spacing.sm },
  copyBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  copyBtnText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  shareBtn: { backgroundColor: colors.secondary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  shareBtnText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  referralCount: { fontSize: 13, color: colors.accent, fontWeight: '600', marginTop: spacing.md },
});
