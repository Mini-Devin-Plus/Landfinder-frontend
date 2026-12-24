import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { useUser } from '../context/UserContext';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

export default function KYCConsentScreen({ navigation }: { navigation: any }) {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [subChecking, setSubChecking] = useState(true);
  const [hasSubscription, setHasSubscription] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const token = await storage.getItem('sessionToken');
        const data = await api.get<any>('/subscriptions/status', token || undefined);
        setHasSubscription(data.isActive);
      } catch {
        setHasSubscription(false);
      } finally {
        setSubChecking(false);
      }
    })();
  }, []);

  const handleAgree = async () => {
    setLoading(true);
    setError('');
    try {
      const token = await storage.getItem('sessionToken');
      await api.post('/kyc/consent', {}, token || undefined);
      navigation.navigate('KYCVerification');
    } catch (err: any) {
      setError(err.message || 'Failed to record consent. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (subChecking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!hasSubscription) {
    return (
      <View style={styles.center}>
        <Text style={styles.blockIcon}>🔒</Text>
        <Text style={styles.blockTitle}>Subscription Required</Text>
        <Text style={styles.blockDesc}>
          You need an active Agent Standard or Agent Pro subscription before verifying your identity.
          This helps us cover the cost of third-party identity checks.
        </Text>
        <TouchableOpacity style={styles.subscribeButton} onPress={() => navigation.navigate('Subscription')}>
          <Text style={styles.subscribeButtonText}>View Subscription Plans</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>🔐</Text>
      </View>

      <Text style={styles.title}>Identity Verification</Text>
      <Text style={styles.subtitle}>
        To list properties on Landfinder, we need to verify your identity. This protects buyers and maintains trust on the platform.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>What we'll collect</Text>
        <View style={styles.item}>
          <Text style={styles.itemIcon}>📋</Text>
          <View style={styles.itemText}>
            <Text style={styles.itemTitle}>Your NIN</Text>
            <Text style={styles.itemDesc}>National Identification Number — entered by you, not stored by Landfinder</Text>
          </View>
        </View>
        <View style={styles.item}>
          <Text style={styles.itemIcon}>🤳</Text>
          <View style={styles.itemText}>
            <Text style={styles.itemTitle}>Face Scan</Text>
            <Text style={styles.itemDesc}>A live selfie matched against your NIN photo on NIMC records</Text>
          </View>
        </View>
        <View style={styles.item}>
          <Text style={styles.itemIcon}>✅</Text>
          <View style={styles.itemText}>
            <Text style={styles.itemTitle}>Liveness Check</Text>
            <Text style={styles.itemDesc}>Confirms you are physically present — prevents photo fraud</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>What we store</Text>
        <Text style={styles.storeText}>
          Only the <Text style={styles.bold}>outcome</Text> of verification is stored — your tier (Bronze/Silver/Gold) and the date verified. Your NIN number and face data are <Text style={styles.bold}>never stored</Text> by Landfinder.
        </Text>
      </View>

      <View style={styles.consentBox}>
        <Text style={styles.consentText}>
          By tapping <Text style={styles.bold}>"I Agree & Continue"</Text>, you consent to your identity being verified by{' '}
          <Text style={styles.bold}>VerifyMe Nigeria Limited</Text> via QoreID, in accordance with the Nigeria Data Protection Act 2023 (NDPA).
        </Text>
        <Text style={styles.consentTimestamp}>
          Your consent will be logged with a timestamp as required by law.
        </Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.agreeButton, loading && styles.buttonDisabled]}
        onPress={handleAgree}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color={colors.surface} />
          : <Text style={styles.agreeButtonText}>I Agree & Continue</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()} disabled={loading}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  blockIcon: { fontSize: 48, marginBottom: spacing.lg },
  blockTitle: { fontSize: 22, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.md, textAlign: 'center' },
  blockDesc: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', lineHeight: 22, marginBottom: spacing.xl },
  subscribeButton: { backgroundColor: colors.primary, paddingVertical: spacing.lg, paddingHorizontal: spacing.xxxl, borderRadius: borderRadius.md, alignItems: 'center', marginBottom: spacing.md, width: '100%' },
  subscribeButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  iconContainer: { alignItems: 'center', marginBottom: spacing.lg },
  icon: { fontSize: 48 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text.primary, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', lineHeight: 22, marginBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.lg },
  item: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  itemIcon: { fontSize: 20, marginRight: spacing.md, marginTop: 2 },
  itemText: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: colors.text.primary, marginBottom: 2 },
  itemDesc: { fontSize: 13, color: colors.text.secondary, lineHeight: 18 },
  storeText: { fontSize: 14, color: colors.text.secondary, lineHeight: 20 },
  bold: { fontWeight: '700', color: colors.text.primary },
  consentBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  consentText: { fontSize: 14, color: colors.text.primary, lineHeight: 20, marginBottom: spacing.sm },
  consentTimestamp: { fontSize: 12, color: colors.text.secondary, fontStyle: 'italic' },
  error: { color: colors.error, fontSize: 14, textAlign: 'center', marginBottom: spacing.md },
  agreeButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  buttonDisabled: { backgroundColor: colors.gray[400] },
  agreeButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: spacing.md },
  cancelButtonText: { color: colors.text.secondary, fontSize: 15 },
});
