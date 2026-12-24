import React, { useState, useEffect, useCallback, useRef, Platform } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = {
  navigation: any;
  route: { params: { dealId: string; payment?: string } };
};

const STEPS = ['INITIATED', 'PENDING_PAYMENT', 'FUNDED', 'CONFIRMED', 'COMPLETED'];

const STEP_LABELS: Record<string, string> = {
  INITIATED: 'Deal Created',
  PENDING_PAYMENT: 'Awaiting Payment',
  FUNDED: 'Funds Secured',
  CONFIRMED: 'Seller Confirmed',
  COMPLETED: 'Deal Complete',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Under Dispute',
};

const STEP_DESC: Record<string, string> = {
  INITIATED: 'Deal has been created and is awaiting payment.',
  PENDING_PAYMENT: 'Waiting for buyer to fund the deal via Flutterwave.',
  FUNDED: 'Funds are held securely. Seller must confirm within 25 business days.',
  CONFIRMED: 'Seller has confirmed. Awaiting final completion.',
  COMPLETED: 'Deal successfully completed. Funds released to seller.',
  CANCELLED: 'This deal has been cancelled.',
  DISPUTED: 'This deal is under dispute review.',
};

export default function DealStatusScreen({ navigation, route }: Props) {
  const { dealId, payment } = route.params;
  const { user } = useUser();
  const [deal, setDeal] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Show payment result banner on arrival from Flutterwave redirect
  useEffect(() => {
    if (payment === 'success') {
      Alert.alert('Payment Confirmed', 'Your funds are now secured. The seller has been notified.');
    } else if (payment === 'failed') {
      Alert.alert('Payment Failed', 'Your payment was not completed. You can retry from the deal screen.');
    }
  }, []);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadDeal = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.get<any>(`/deals/${dealId}`, token || undefined);
      setDeal(data);
      // Stop polling once we move past PENDING_PAYMENT
      if (data.status !== 'PENDING_PAYMENT' && pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load deal');
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    loadDeal();
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [loadDeal]);

  // Auto-poll every 5s while awaiting payment confirmation
  useEffect(() => {
    if (deal?.status === 'PENDING_PAYMENT' && !pollRef.current) {
      pollRef.current = setInterval(loadDeal, 5000);
    }
  }, [deal?.status]);

  const transitionDeal = async (newStatus: string) => {
    setUpdating(true);
    try {
      const token = await storage.getItem('sessionToken');
      await api.patch<any>(`/deals/${dealId}`, { status: newStatus }, token || undefined);
      await loadDeal();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update deal');
    } finally {
      setUpdating(false);
    }
  };

  const isBuyer = deal?.buyer_id === user?.id;
  const isSeller = deal?.seller_id === user?.id;
  const status = deal?.status || 'INITIATED';
  const currentStep = STEPS.indexOf(status);

  const getNextAction = () => {
    if (status === 'INITIATED' && isBuyer) return { label: 'Fund Deal', next: 'PENDING_PAYMENT' };
    if (status === 'FUNDED' && isSeller) return { label: 'Confirm Receipt', next: 'CONFIRMED' };
    if (status === 'CONFIRMED' && isBuyer) return { label: 'Complete Deal', next: 'COMPLETED' };
    return null;
  };

  const nextAction = getNextAction();
  const canReview = status === 'COMPLETED' && isBuyer;

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!deal) {
    return <View style={styles.centered}><Text style={styles.errorText}>Deal not found</Text></View>;
  }

  return (
    <ScrollView style={styles.container}>
      {/* Awaiting Payment Banner */}
      {status === 'PENDING_PAYMENT' && (
        <View style={styles.pendingBanner}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.pendingBannerText}>Waiting for payment confirmation...</Text>
          <TouchableOpacity onPress={loadDeal}>
            <Text style={styles.pendingRefresh}>Refresh</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Deal Status</Text>
        <View style={[styles.statusBadge, status === 'COMPLETED' ? styles.badgeComplete : status === 'CANCELLED' ? styles.badgeCancelled : styles.badgeActive]}>
          <Text style={styles.statusBadgeText}>{STEP_LABELS[status] || status}</Text>
        </View>
      </View>

      {/* Property Info */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Property</Text>
        <Text style={styles.cardValue}>{deal.properties?.title || 'Property'}</Text>
        <Text style={styles.cardSub}>{deal.properties?.location}</Text>
        <View style={styles.divider} />
        <View style={styles.row}>
          <View>
            <Text style={styles.cardLabel}>Deal Type</Text>
            <Text style={styles.cardValue}>{deal.deal_type === 'escrow' ? 'Fund Protection' : 'Standard'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.cardLabel}>Amount</Text>
            <Text style={[styles.cardValue, { color: colors.accent }]}>₦{parseFloat(deal.amount).toLocaleString()}</Text>
          </View>
        </View>
      </View>

      {/* Progress Tracker */}
      {!['CANCELLED', 'DISPUTED'].includes(status) && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Progress</Text>
          {STEPS.map((step, index) => {
            const isDone = index < currentStep;
            const isCurrent = index === currentStep;
            return (
              <View key={step} style={styles.stepRow}>
                <View style={styles.stepLeft}>
                  <View style={[styles.stepDot, isDone ? styles.stepDotDone : isCurrent ? styles.stepDotCurrent : styles.stepDotPending]}>
                    {isDone && <Text style={styles.stepCheck}>✓</Text>}
                    {isCurrent && <View style={styles.stepDotInner} />}
                  </View>
                  {index < STEPS.length - 1 && (
                    <View style={[styles.stepLine, isDone && styles.stepLineDone]} />
                  )}
                </View>
                <View style={styles.stepContent}>
                  <Text style={[styles.stepLabel, isCurrent && styles.stepLabelCurrent]}>{STEP_LABELS[step]}</Text>
                  {isCurrent && <Text style={styles.stepDesc}>{STEP_DESC[step]}</Text>}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Parties */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Parties</Text>
        <View style={styles.row}>
          <View>
            <Text style={styles.cardLabel}>Buyer</Text>
            <Text style={styles.cardValue}>{deal.users_deals_buyer_idTousers?.name || '—'}</Text>
            <Text style={styles.cardSub}>{isBuyer ? '(You)' : ''}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.cardLabel}>Seller</Text>
            <Text style={styles.cardValue}>{deal.users_deals_seller_idTousers?.name || '—'}</Text>
            <Text style={styles.cardSub}>{isSeller ? '(You)' : ''}</Text>
          </View>
        </View>
      </View>

      {/* Action Button */}
      {nextAction && (
        <TouchableOpacity
          style={[styles.actionButton, updating && styles.actionButtonDisabled]}
          onPress={() => transitionDeal(nextAction.next)}
          disabled={updating}
        >
          {updating
            ? <ActivityIndicator color={colors.surface} />
            : <Text style={styles.actionButtonText}>{nextAction.label}</Text>
          }
        </TouchableOpacity>
      )}

      {/* Cancel button — only for INITIATED or PENDING_PAYMENT */}
      {['INITIATED', 'PENDING_PAYMENT'].includes(status) && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => Alert.alert('Cancel Deal', 'Are you sure you want to cancel this deal?', [
            { text: 'No' },
            { text: 'Yes, Cancel', style: 'destructive', onPress: () => transitionDeal('CANCELLED') }
          ])}
        >
          <Text style={styles.cancelButtonText}>Cancel Deal</Text>
        </TouchableOpacity>
      )}

      {/* Leave a Review — only for buyer after COMPLETED */}
      {canReview && (
        <TouchableOpacity
          style={styles.reviewButton}
          onPress={() => navigation.navigate('SubmitReview', {
            dealId,
            agentId: deal.seller_id,
            agentName: deal.users_deals_seller_idTousers?.name || 'Agent',
          })}
        >
          <Text style={styles.reviewButtonText}>⭐ Leave a Review</Text>
        </TouchableOpacity>
      )}

      <View style={{ height: spacing.xxxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: colors.error, fontSize: 16 },
  header: { padding: spacing.xl, backgroundColor: colors.surface, alignItems: 'center', gap: spacing.md },
  title: { fontSize: 22, fontWeight: '700', color: colors.text.primary },
  statusBadge: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: borderRadius.xl },
  badgeActive: { backgroundColor: colors.primary + '20' },
  badgeComplete: { backgroundColor: colors.accent + '20' },
  badgeCancelled: { backgroundColor: colors.error + '20' },
  statusBadgeText: { fontSize: 14, fontWeight: '700', color: colors.text.primary },
  card: { backgroundColor: colors.surface, margin: spacing.md, marginTop: spacing.sm, padding: spacing.xl, borderRadius: borderRadius.lg },
  cardLabel: { fontSize: 12, color: colors.text.secondary, marginBottom: 2 },
  cardValue: { fontSize: 16, fontWeight: '600', color: colors.text.primary },
  cardSub: { fontSize: 12, color: colors.text.light, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.lg },
  stepRow: { flexDirection: 'row', marginBottom: 0 },
  stepLeft: { alignItems: 'center', width: 32, marginRight: spacing.md },
  stepDot: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  stepDotDone: { backgroundColor: colors.accent },
  stepDotCurrent: { backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.primary + '40' },
  stepDotPending: { backgroundColor: colors.border, borderWidth: 2, borderColor: colors.border },
  stepDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.surface },
  stepCheck: { color: colors.surface, fontSize: 12, fontWeight: '700' },
  stepLine: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2, minHeight: 24 },
  stepLineDone: { backgroundColor: colors.accent },
  stepContent: { flex: 1, paddingBottom: spacing.lg },
  stepLabel: { fontSize: 14, fontWeight: '600', color: colors.text.secondary, paddingTop: 2 },
  stepLabelCurrent: { color: colors.text.primary },
  stepDesc: { fontSize: 12, color: colors.text.secondary, marginTop: 4, lineHeight: 18 },
  actionButton: { margin: spacing.xl, backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  actionButtonDisabled: { backgroundColor: colors.gray[400] },
  actionButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  cancelButton: { marginHorizontal: spacing.xl, marginBottom: spacing.md, paddingVertical: spacing.md, alignItems: 'center' },
  cancelButtonText: { color: colors.error, fontSize: 14, fontWeight: '600' },
  reviewButton: { margin: spacing.xl, marginTop: 0, backgroundColor: colors.secondary + '20', paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center', borderWidth: 1, borderColor: colors.secondary },
  reviewButtonText: { color: colors.secondary, fontSize: 15, fontWeight: '700' },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary + '12', padding: spacing.md, paddingHorizontal: spacing.xl, gap: spacing.md },
  pendingBannerText: { flex: 1, fontSize: 13, color: colors.primary, fontWeight: '500' },
  pendingRefresh: { fontSize: 13, color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
});
