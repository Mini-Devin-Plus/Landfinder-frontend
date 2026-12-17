import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

const TIER_CONFIG = {
  None:   { icon: '⬜', color: colors.gray[400], label: 'Not Verified',   desc: 'Verify your identity to start listing properties.' },
  Bronze: { icon: '🥉', color: colors.trust.bronze, label: 'Bronze Agent', desc: 'Identity verified via NIN + Face Match + Liveness.' },
  Silver: { icon: '🥈', color: colors.trust.silver, label: 'Silver Agent', desc: 'Enhanced verification with BVN confirmed.' },
  Gold:   { icon: '🥇', color: colors.trust.gold,   label: 'Gold Agent',   desc: 'Top-rated agent — 10+ completed deals, 4.5★ average.' },
};

export default function KYCStatusScreen({ navigation }: { navigation: any }) {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStatus(); }, []);

  const loadStatus = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.get<any>('/kyc/status', token || undefined);
      setStatus(data);
    } catch (err) {
      console.error('KYC status load failed:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const tier = (status?.tier || 'None') as keyof typeof TIER_CONFIG;
  const config = TIER_CONFIG[tier] || TIER_CONFIG.None;
  const isVerified = tier !== 'None' && status?.verificationStatus === 'Verified';
  const isPending = status?.latestSession?.status === 'PENDING';

  return (
    <View style={styles.container}>
      <View style={styles.tierCard}>
        <Text style={styles.tierIcon}>{config.icon}</Text>
        <Text style={[styles.tierLabel, { color: config.color }]}>{config.label}</Text>
        <Text style={styles.tierDesc}>{config.desc}</Text>
        {isVerified && status?.verifiedAt && (
          <Text style={styles.verifiedDate}>
            Verified on {new Date(status.verifiedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        )}
      </View>

      {isPending && (
        <View style={styles.pendingBox}>
          <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: spacing.sm }} />
          <Text style={styles.pendingText}>Verification in progress...</Text>
        </View>
      )}

      {!isVerified && !isPending && (
        <TouchableOpacity
          style={styles.verifyButton}
          onPress={() => navigation.navigate('KYCConsent')}
        >
          <Text style={styles.verifyButtonText}>
            {status?.latestSession?.status === 'FAILED' ? 'Retry Verification' : 'Start Verification'}
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.tierGuide}>
        <Text style={styles.guideTitle}>Verification Tiers</Text>
        {Object.entries(TIER_CONFIG).filter(([k]) => k !== 'None').map(([key, cfg]) => (
          <View key={key} style={styles.guideRow}>
            <Text style={styles.guideIcon}>{cfg.icon}</Text>
            <View style={styles.guideText}>
              <Text style={[styles.guideTier, { color: cfg.color }]}>{cfg.label}</Text>
              <Text style={styles.guideDesc}>{cfg.desc}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tierCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xxxl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tierIcon: { fontSize: 56, marginBottom: spacing.md },
  tierLabel: { fontSize: 22, fontWeight: '700', marginBottom: spacing.sm },
  tierDesc: { fontSize: 14, color: colors.text.secondary, textAlign: 'center', lineHeight: 20 },
  verifiedDate: { fontSize: 13, color: colors.accent, marginTop: spacing.sm, fontWeight: '600' },
  pendingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  pendingText: { fontSize: 14, color: colors.primary },
  verifyButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  verifyButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  tierGuide: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  guideTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.lg },
  guideRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  guideIcon: { fontSize: 24, marginRight: spacing.md },
  guideText: { flex: 1 },
  guideTier: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  guideDesc: { fontSize: 13, color: colors.text.secondary, lineHeight: 18 },
});
