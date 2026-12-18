import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking, Platform } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props {
  route: { params: { propertyId: string; propertyAddress: string; verifierType: 'agent' | 'buyer' } };
  navigation: any;
}

type Level = 'digital' | 'full';
type Stage = 'select' | 'paying' | 'processing' | 'success' | 'failed';

const PRICING = {
  agent: { digital: 12500, full: 100000 },
  buyer: { digital: 25000, full: 120000 },
};

export default function PropertyVerificationScreen({ route, navigation }: Props) {
  const { propertyId, propertyAddress, verifierType } = route.params;
  const [selectedLevel, setSelectedLevel] = useState<Level | null>(null);
  const [stage, setStage] = useState<Stage>('select');
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const price = selectedLevel ? PRICING[verifierType][selectedLevel] : 0;

  const handleProceed = async () => {
    if (!selectedLevel) return;
    setStage('paying');
    setError('');
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.post<any>('/kyc/property/initiate', {
        propertyId,
        verifierType,
        verificationLevel: selectedLevel,
      }, token || undefined);

      setSessionId(data.sessionId);

      // Open Paystack payment URL
      const url = data.paystackAuthUrl;
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
        // After returning from browser, show confirm screen
        setStage('processing');
      } else {
        setError('Could not open payment page. Please try again.');
        setStage('select');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to initiate payment. Please try again.');
      setStage('select');
    }
  };

  const handleConfirmPayment = async (paystackRef: string) => {
    setStage('processing');
    setError('');
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.post<any>('/kyc/property/confirm-payment', {
        sessionId,
        paystackRef,
      }, token || undefined);

      setSuccessMessage(data.message);
      setStage('success');
    } catch (err: any) {
      setError(err.message || 'Payment confirmation failed. Please contact support.');
      setStage('failed');
    }
  };

  if (stage === 'success') {
    const isFullVerification = selectedLevel === 'full';
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>{isFullVerification ? '🏠' : '✅'}</Text>
        <Text style={styles.resultTitle}>
          {isFullVerification ? 'Inspection Scheduled!' : 'Verification Submitted!'}
        </Text>
        <Text style={styles.resultDesc}>{successMessage}</Text>
        {isFullVerification && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              📞 A Landfinder inspector will call you within 2 business days to schedule the physical visit.
            </Text>
          </View>
        )}
        <TouchableOpacity style={styles.doneButton} onPress={() => navigation.goBack()}>
          <Text style={styles.doneButtonText}>Back to Property</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (stage === 'failed') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>❌</Text>
        <Text style={styles.resultTitle}>Something Went Wrong</Text>
        <Text style={styles.resultDesc}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => { setStage('select'); setError(''); }}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (stage === 'processing') {
    return (
      <View style={styles.resultContainer}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: spacing.xl }} />
        <Text style={styles.resultTitle}>Confirming Payment</Text>
        <Text style={styles.resultDesc}>
          Once your payment is confirmed, we will start the verification process.
        </Text>
        <Text style={styles.processingNote}>
          If you have completed payment, tap the button below.
        </Text>
        <TouchableOpacity
          style={[styles.doneButton, { marginTop: spacing.xl }]}
          onPress={() => handleConfirmPayment(sessionId)}
        >
          <Text style={styles.doneButtonText}>I Have Paid</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={() => { setStage('select'); setError(''); }}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isAgent = verifierType === 'agent';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {isAgent ? 'Verify Your Property' : 'Independent Property Verification'}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>{propertyAddress}</Text>
      </View>

      <Text style={styles.sectionLabel}>Choose Verification Type</Text>

      {/* Digital Only Card */}
      <TouchableOpacity
        style={[styles.card, selectedLevel === 'digital' && styles.cardSelected]}
        onPress={() => setSelectedLevel('digital')}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardIcon}>🔍</Text>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Digital Verification</Text>
            {selectedLevel === 'digital' && <Text style={styles.selectedBadge}>✓ Selected</Text>}
          </View>
        </View>
        <View style={styles.cardFeatures}>
          <Text style={styles.feature}>✅ CoreID address records check</Text>
          <Text style={styles.feature}>✅ Ownership document verification</Text>
          <Text style={styles.feature}>✅ "Digitally Verified" badge on listing</Text>
          <Text style={styles.feature}>⚡ Results within 24 hours</Text>
        </View>
        <View style={styles.cardFooter}>
          <Text style={styles.cardPrice}>
            ₦{PRICING[verifierType].digital.toLocaleString()}
          </Text>
          <Text style={styles.cardPriceLabel}>one-time</Text>
        </View>
      </TouchableOpacity>

      {/* Digital + Physical Card */}
      <TouchableOpacity
        style={[styles.card, styles.cardPremium, selectedLevel === 'full' && styles.cardSelected]}
        onPress={() => setSelectedLevel('full')}
        activeOpacity={0.8}
      >
        <View style={styles.premiumBadge}>
          <Text style={styles.premiumBadgeText}>MOST TRUSTED</Text>
        </View>
        <View style={styles.cardHeader}>
          <Text style={styles.cardIcon}>🏠</Text>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Full Verification</Text>
            {selectedLevel === 'full' && <Text style={styles.selectedBadge}>✓ Selected</Text>}
          </View>
        </View>
        <View style={styles.cardFeatures}>
          <Text style={styles.feature}>✅ Everything in Digital, PLUS:</Text>
          <Text style={styles.feature}>✅ Physical site inspection by Landfinder agent</Text>
          <Text style={styles.feature}>✅ "Fully Verified" gold badge on listing</Text>
          <Text style={styles.feature}>✅ Full inspection report PDF</Text>
          <Text style={styles.feature}>📅 Inspector visits within 2 business days</Text>
        </View>
        <View style={styles.cardFooter}>
          <Text style={[styles.cardPrice, { color: colors.secondary }]}>
            ₦{PRICING[verifierType].full.toLocaleString()}
          </Text>
          <Text style={styles.cardPriceLabel}>one-time</Text>
        </View>
      </TouchableOpacity>

      {!isAgent && (
        <View style={styles.buyerNote}>
          <Text style={styles.buyerNoteText}>
            💡 This is your independent verification — separate from any verification the agent may have done. Your own due diligence.
          </Text>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.proceedButton, (!selectedLevel || stage === 'paying') && styles.buttonDisabled]}
        onPress={handleProceed}
        disabled={!selectedLevel || stage === 'paying'}
      >
        {stage === 'paying'
          ? <ActivityIndicator color={colors.surface} />
          : <Text style={styles.proceedButtonText}>
              {selectedLevel
                ? `Pay ₦${price.toLocaleString()} & Verify`
                : 'Select a Verification Type'}
            </Text>
        }
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  header: { marginBottom: spacing.xl },
  title: { fontSize: 22, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.sm },
  subtitle: { fontSize: 14, color: colors.text.secondary, lineHeight: 20 },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.text.secondary, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
  },
  cardPremium: { borderColor: colors.secondary + '40' },
  cardSelected: { borderColor: colors.primary, backgroundColor: '#F0F4F8' },
  premiumBadge: {
    backgroundColor: colors.secondary,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  premiumBadgeText: { color: colors.surface, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  cardIcon: { fontSize: 28, marginRight: spacing.md },
  cardTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary },
  selectedBadge: { fontSize: 13, color: colors.primary, fontWeight: '700' },
  cardFeatures: { marginBottom: spacing.lg },
  feature: { fontSize: 14, color: colors.text.secondary, lineHeight: 24 },
  cardFooter: { flexDirection: 'row', alignItems: 'baseline', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  cardPrice: { fontSize: 24, fontWeight: '700', color: colors.primary, marginRight: spacing.sm },
  cardPriceLabel: { fontSize: 13, color: colors.text.secondary },
  buyerNote: {
    backgroundColor: '#EFF6FF',
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  buyerNoteText: { fontSize: 13, color: colors.text.secondary, lineHeight: 20 },
  error: { color: colors.error, fontSize: 14, marginBottom: spacing.md, textAlign: 'center' },
  proceedButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  buttonDisabled: { backgroundColor: colors.gray[300] },
  proceedButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: spacing.md },
  cancelButtonText: { color: colors.text.secondary, fontSize: 15 },
  resultContainer: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: spacing.xxxl },
  resultIcon: { fontSize: 64, marginBottom: spacing.xl },
  resultTitle: { fontSize: 24, fontWeight: '700', color: colors.text.primary, textAlign: 'center', marginBottom: spacing.md },
  resultDesc: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', lineHeight: 22, marginBottom: spacing.xl },
  processingNote: { fontSize: 13, color: colors.text.light, fontStyle: 'italic', textAlign: 'center', marginBottom: spacing.md },
  infoBox: { backgroundColor: '#EFF6FF', borderRadius: borderRadius.md, padding: spacing.lg, marginBottom: spacing.xl, borderWidth: 1, borderColor: '#BFDBFE' },
  infoText: { fontSize: 14, color: colors.text.secondary, lineHeight: 20 },
  doneButton: { backgroundColor: colors.accent, paddingVertical: spacing.lg, paddingHorizontal: spacing.xxxl, borderRadius: borderRadius.md, alignItems: 'center' },
  doneButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  retryButton: { backgroundColor: colors.primary, paddingVertical: spacing.lg, paddingHorizontal: spacing.xxxl, borderRadius: borderRadius.md, alignItems: 'center', marginBottom: spacing.md },
  retryButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
});
