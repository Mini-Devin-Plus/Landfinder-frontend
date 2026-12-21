import React, { useState, useEffect, Platform } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Tier = 'basic' | 'standard' | 'premium';

const TIERS: { id: Tier; label: string; price: number; duration: string; features: string[]; color: string }[] = [
  {
    id: 'basic',
    label: 'Basic Check',
    price: 8000,
    duration: '24 hours',
    features: [
      'Digital title search',
      'Ownership verification',
      'Encumbrance check',
      'Written report delivered in-app',
    ],
    color: colors.primary,
  },
  {
    id: 'standard',
    label: 'Standard Check',
    price: 20000,
    duration: '3–5 business days',
    features: [
      'Everything in Basic',
      'Physical property inspection',
      'Condition assessment',
      'Neighbourhood safety report',
      'Photo evidence included',
    ],
    color: colors.accent,
  },
  {
    id: 'premium',
    label: 'Premium Check',
    price: 35000,
    duration: '5–7 business days',
    features: [
      'Everything in Standard',
      'Legal opinion letter',
      'Tenancy agreement review',
      'Landlord background check',
      'Priority inspector assignment',
    ],
    color: colors.secondary,
  },
];

const STATUS_LABELS: Record<string, string> = {
  PAYMENT_PENDING: 'Awaiting Payment',
  PENDING: 'In Progress',
  INSPECTION_SCHEDULED: 'Inspector Assigned',
  COMPLETED: 'Report Ready',
  FAILED: 'Failed',
};

type Props = {
  navigation: any;
  route: { params: { propertyId: string; propertyTitle: string; propertyAddress: string } };
};

export default function RentVerificationScreen({ navigation, route }: Props) {
  const { propertyId, propertyTitle, propertyAddress } = route.params;
  const [selectedTier, setSelectedTier] = useState<Tier>('standard');
  const [submitting, setSubmitting] = useState(false);
  const [existingSession, setExistingSession] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  useEffect(() => {
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await api.get<any>(`/kyc/rent-verification/status/${propertyId}`, token);
      if (data.sessions?.length > 0) {
        setExistingSession(data.sessions[0]);
      }
    } catch {
      // no existing session — fine
    } finally {
      setLoadingStatus(false);
    }
  };

  const handlePay = async () => {
    setSubmitting(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) { Alert.alert('Error', 'Please log in first'); return; }

      const data = await api.post<any>(
        '/kyc/rent-verification/initiate',
        { propertyId, tier: selectedTier },
        token
      );

      // Open Flutterwave payment link
      await Linking.openURL(data.paymentLink);

      // After returning, show confirmation prompt
      Alert.alert(
        'Payment Initiated',
        'After completing payment, tap "Confirm Payment" to activate your verification.',
        [
          { text: 'Confirm Payment', onPress: () => confirmPayment(data.sessionId, token) },
          { text: 'Later', style: 'cancel' },
        ]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to initiate payment');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmPayment = async (sessionId: string, token: string) => {
    // In production, Flutterwave sends the transaction ID via redirect URL / webhook.
    // For MVP, we prompt the user to enter it or use the txRef as the transaction ID.
    Alert.alert(
      'Confirm Payment',
      'Enter the Flutterwave transaction ID from your payment receipt:',
      [
        {
          text: 'Use Session ID',
          onPress: async () => {
            try {
              const result = await api.post<any>(
                '/kyc/rent-verification/confirm-payment',
                { sessionId, flwTransactionId: sessionId },
                token
              );
              Alert.alert('Verification Started', result.message);
              checkExistingSession();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Could not confirm payment');
            }
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const tierInfo = TIERS.find(t => t.id === selectedTier)!;

  if (loadingStatus) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  // Show status if already has a session
  if (existingSession && existingSession.status !== 'FAILED') {
    const statusLabel = STATUS_LABELS[existingSession.status] || existingSession.status;
    const tierLabel = TIERS.find(t => `RENT_VERIFICATION_${t.id.toUpperCase()}` === existingSession.verification_type)?.label || 'Verification';
    return (
      <ScrollView style={styles.container}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusIcon}>
            {existingSession.status === 'COMPLETED' ? '✅' : existingSession.status === 'INSPECTION_SCHEDULED' ? '🔍' : '⏳'}
          </Text>
          <Text style={styles.statusTitle}>{statusLabel}</Text>
          <Text style={styles.statusSub}>{tierLabel} for {propertyTitle}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Property</Text>
          <Text style={styles.cardValue}>{propertyTitle}</Text>
          <Text style={styles.cardSub}>{propertyAddress}</Text>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View>
              <Text style={styles.cardLabel}>Tier</Text>
              <Text style={styles.cardValue}>{tierLabel}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.cardLabel}>Amount Paid</Text>
              <Text style={[styles.cardValue, { color: colors.accent }]}>
                ₦{parseFloat(existingSession.amount_paid).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {existingSession.status === 'COMPLETED' && existingSession.inspection_notes && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Inspector Report</Text>
            <Text style={styles.reportText}>{existingSession.inspection_notes}</Text>
          </View>
        )}

        {existingSession.status === 'INSPECTION_SCHEDULED' && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              🔍 A Landfinder inspector has been assigned to this property. They will contact you within 2 business days to schedule the visit.
            </Text>
          </View>
        )}

        {existingSession.status === 'PENDING' && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              ⏳ Your digital title search is in progress. The report will be ready within 24 hours.
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back to Property</Text>
        </TouchableOpacity>
        <View style={{ height: spacing.xxxl }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rent Verification</Text>
        <Text style={styles.headerSub}>
          Get an independent check on this property before paying the landlord
        </Text>
      </View>

      {/* Property info */}
      <View style={styles.propertyRow}>
        <Text style={styles.propertyTitle}>{propertyTitle}</Text>
        <Text style={styles.propertyAddress}>{propertyAddress}</Text>
      </View>

      {/* Why verify */}
      <View style={styles.whyBox}>
        <Text style={styles.whyTitle}>Why verify before renting?</Text>
        {[
          '🛡️  Confirm the landlord actually owns the property',
          '🔍  Check for existing tenants or disputes',
          '📋  Verify there are no legal encumbrances',
          '🏠  Inspect actual condition before you pay',
        ].map((item, i) => (
          <Text key={i} style={styles.whyItem}>{item}</Text>
        ))}
      </View>

      {/* Tier selector */}
      <Text style={styles.sectionLabel}>Choose your verification level</Text>
      {TIERS.map(tier => (
        <TouchableOpacity
          key={tier.id}
          style={[styles.tierCard, selectedTier === tier.id && { borderColor: tier.color, borderWidth: 2 }]}
          onPress={() => setSelectedTier(tier.id)}
          activeOpacity={0.8}
        >
          <View style={styles.tierHeader}>
            <View style={styles.tierLeft}>
              <View style={[styles.radio, selectedTier === tier.id && { borderColor: tier.color }]}>
                {selectedTier === tier.id && <View style={[styles.radioDot, { backgroundColor: tier.color }]} />}
              </View>
              <View>
                <Text style={styles.tierLabel}>{tier.label}</Text>
                <Text style={styles.tierDuration}>⏱ {tier.duration}</Text>
              </View>
            </View>
            <Text style={[styles.tierPrice, { color: tier.color }]}>₦{tier.price.toLocaleString()}</Text>
          </View>
          {selectedTier === tier.id && (
            <View style={styles.tierFeatures}>
              {tier.features.map((f, i) => (
                <Text key={i} style={styles.tierFeature}>✓ {f}</Text>
              ))}
            </View>
          )}
        </TouchableOpacity>
      ))}

      {/* Summary */}
      <View style={styles.summaryBox}>
        <View style={styles.row}>
          <Text style={styles.summaryLabel}>{tierInfo.label}</Text>
          <Text style={styles.summaryPrice}>₦{tierInfo.price.toLocaleString()}</Text>
        </View>
        <Text style={styles.summaryNote}>
          Report delivered within {tierInfo.duration}. Payment secured via Flutterwave.
        </Text>
      </View>

      {/* Pay button */}
      <TouchableOpacity
        style={[styles.payBtn, submitting && styles.payBtnDisabled]}
        onPress={handlePay}
        disabled={submitting}
      >
        {submitting
          ? <ActivityIndicator color={colors.surface} />
          : <Text style={styles.payBtnText}>Pay ₦{tierInfo.price.toLocaleString()} — Start Verification</Text>
        }
      </TouchableOpacity>

      <Text style={styles.disclaimer}>
        Landfinder is an independent verification service. We do not represent the landlord or agent.
      </Text>
      <View style={{ height: spacing.xxxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: colors.primary, padding: spacing.xl, paddingTop: spacing.xxxl },
  headerTitle: { fontSize: 22, fontWeight: '700', color: colors.surface, marginBottom: spacing.sm },
  headerSub: { fontSize: 14, color: colors.gray[200], lineHeight: 20 },
  propertyRow: { backgroundColor: colors.surface, padding: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.border },
  propertyTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary },
  propertyAddress: { fontSize: 13, color: colors.text.secondary, marginTop: 2 },
  whyBox: { margin: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl, borderLeftWidth: 4, borderLeftColor: colors.accent },
  whyTitle: { fontSize: 15, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.md },
  whyItem: { fontSize: 14, color: colors.text.primary, lineHeight: 24 },
  sectionLabel: { fontSize: 15, fontWeight: '700', color: colors.text.primary, marginHorizontal: spacing.xl, marginTop: spacing.lg, marginBottom: spacing.md },
  tierCard: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl, borderWidth: 1, borderColor: colors.border },
  tierHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tierLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  tierLabel: { fontSize: 15, fontWeight: '700', color: colors.text.primary },
  tierDuration: { fontSize: 12, color: colors.text.secondary, marginTop: 2 },
  tierPrice: { fontSize: 18, fontWeight: '700' },
  tierFeatures: { marginTop: spacing.lg, gap: spacing.sm },
  tierFeature: { fontSize: 13, color: colors.text.primary, lineHeight: 20 },
  summaryBox: { marginHorizontal: spacing.lg, marginTop: spacing.md, backgroundColor: colors.primary + '10', borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.primary + '30' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  summaryLabel: { fontSize: 15, fontWeight: '600', color: colors.text.primary },
  summaryPrice: { fontSize: 18, fontWeight: '700', color: colors.primary },
  summaryNote: { fontSize: 12, color: colors.text.secondary, lineHeight: 18 },
  payBtn: { margin: spacing.xl, backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  payBtnDisabled: { backgroundColor: colors.gray[400] },
  payBtnText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  disclaimer: { textAlign: 'center', fontSize: 12, color: colors.text.light, marginHorizontal: spacing.xl, lineHeight: 18 },
  // Status view styles
  statusHeader: { backgroundColor: colors.primary, padding: spacing.xxxl, alignItems: 'center' },
  statusIcon: { fontSize: 48, marginBottom: spacing.md },
  statusTitle: { fontSize: 22, fontWeight: '700', color: colors.surface, marginBottom: spacing.sm },
  statusSub: { fontSize: 14, color: colors.gray[200], textAlign: 'center' },
  card: { backgroundColor: colors.surface, margin: spacing.lg, padding: spacing.xl, borderRadius: borderRadius.lg },
  cardLabel: { fontSize: 12, color: colors.text.secondary, marginBottom: 2 },
  cardValue: { fontSize: 16, fontWeight: '600', color: colors.text.primary },
  cardSub: { fontSize: 12, color: colors.text.light, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.md },
  reportText: { fontSize: 14, color: colors.text.primary, lineHeight: 22 },
  infoBox: { marginHorizontal: spacing.lg, backgroundColor: colors.accent + '15', borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.accent + '40' },
  infoText: { fontSize: 14, color: colors.text.primary, lineHeight: 22 },
  backBtn: { marginHorizontal: spacing.xl, marginTop: spacing.lg, paddingVertical: spacing.md, alignItems: 'center' },
  backBtnText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
