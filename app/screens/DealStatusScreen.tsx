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
  const [disputing, setDisputing] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [checklist, setChecklist] = useState<any>(null);
  const [checklistState, setChecklistState] = useState({ documentsReviewed: false, inspectionDone: false, termsAgreed: false });
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingChecklist, setSubmittingChecklist] = useState(false);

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
      const [dealData, docsData] = await Promise.all([
        api.get<any>(`/deals/${dealId}`, token || undefined),
        api.get<any>(`/deals/${dealId}/documents`, token || undefined).catch(() => ({ documents: [], checklist: null }))
      ]);
      setDeal(dealData);
      setDocuments(docsData.documents || []);
      if (docsData.checklist) {
        setChecklist(docsData.checklist);
        setChecklistState({
          documentsReviewed: docsData.checklist.documents_reviewed || false,
          inspectionDone: docsData.checklist.inspection_done || false,
          termsAgreed: docsData.checklist.terms_agreed || false,
        });
      }
      if (dealData.status !== 'PENDING_PAYMENT' && pollRef.current) {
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

  const uploadDocument = async () => {
    Alert.prompt(
      'Upload Document',
      'Paste the document URL (from your file upload):',
      async (url) => {
        if (!url?.trim()) return;
        setUploadingDoc(true);
        try {
          const token = await storage.getItem('sessionToken');
          await api.post(`/deals/${dealId}/documents`, { fileUrl: url.trim(), documentType: 'title_deed', label: 'Title Document' }, token || undefined);
          await loadDeal();
        } catch (err: any) {
          Alert.alert('Error', err.message || 'Failed to upload document');
        } finally {
          setUploadingDoc(false);
        }
      },
      'plain-text'
    );
  };

  const submitChecklist = async () => {
    setSubmittingChecklist(true);
    try {
      const token = await storage.getItem('sessionToken');
      await api.post(`/deals/${dealId}/checklist`, checklistState, token || undefined);
      await loadDeal();
      Alert.alert('Checklist Submitted', 'The seller has been notified that you are ready.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit checklist');
    } finally {
      setSubmittingChecklist(false);
    }
  };

  const raiseDispute = () => {
    Alert.prompt(
      'Raise a Dispute',
      'Describe the issue with this deal:',
      async (reason) => {
        if (!reason?.trim()) return;
        setDisputing(true);
        try {
          const token = await storage.getItem('sessionToken');
          await api.post(`/disputes/${dealId}`, { reason: reason.trim() }, token || undefined);
          await loadDeal();
          Alert.alert('Dispute Raised', 'Our team will review your dispute and contact both parties.');
        } catch (err: any) {
          Alert.alert('Error', err.message || 'Failed to raise dispute');
        } finally {
          setDisputing(false);
        }
      },
      'plain-text'
    );
  };

  const isBuyer = deal?.buyer_id === user?.id;
  const isSeller = deal?.seller_id === user?.id;
  const status = deal?.status || 'INITIATED';
  const currentStep = STEPS.indexOf(status);

  const getNextAction = () => {
    if (status === 'INITIATED' && isBuyer) return { label: 'Fund Deal', next: 'PENDING_PAYMENT' };
    if (status === 'FUNDED' && isSeller) {
      const checklistDone = checklist?.documents_reviewed && checklist?.terms_agreed;
      const hasDocs = documents.length > 0;
      if (!hasDocs) return null; // must upload docs first
      if (!checklistDone) return null; // must wait for buyer checklist
      return { label: 'Confirm Receipt', next: 'CONFIRMED' };
    }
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

      {/* Documents & Checklist — shown when FUNDED */}
      {status === 'FUNDED' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Documents & Checklist</Text>

          {/* Seller: upload documents */}
          {isSeller && (
            <View style={styles.docsSection}>
              <Text style={styles.docsSectionLabel}>Your Documents ({documents.length} uploaded)</Text>
              {documents.map((doc: any) => (
                <View key={doc.id} style={styles.docRow}>
                  <Text style={styles.docIcon}>📄</Text>
                  <Text style={styles.docLabel}>{doc.label || doc.document_type}</Text>
                </View>
              ))}
              <TouchableOpacity style={styles.uploadButton} onPress={uploadDocument} disabled={uploadingDoc}>
                <Text style={styles.uploadButtonText}>{uploadingDoc ? 'Uploading...' : '+ Upload Document'}</Text>
              </TouchableOpacity>
              {documents.length === 0 && (
                <Text style={styles.docsHint}>Upload at least 1 document (title deed, survey, etc.) before the buyer can confirm.</Text>
              )}
            </View>
          )}

          {/* Buyer: checklist */}
          {isBuyer && (
            <View style={styles.docsSection}>
              <Text style={styles.docsSectionLabel}>Your Checklist</Text>
              {documents.length === 0 ? (
                <Text style={styles.docsHint}>Waiting for seller to upload documents...</Text>
              ) : (
                <>
                  {([
                    { key: 'documentsReviewed', label: 'I have reviewed all uploaded documents' },
                    { key: 'inspectionDone', label: 'Physical inspection completed (optional)' },
                    { key: 'termsAgreed', label: 'I agree to the deal terms and conditions' },
                  ] as { key: keyof typeof checklistState; label: string }[]).map(item => (
                    <TouchableOpacity
                      key={item.key}
                      style={styles.checkRow}
                      onPress={() => setChecklistState(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                    >
                      <View style={[styles.checkbox, checklistState[item.key] && styles.checkboxChecked]}>
                        {checklistState[item.key] && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <Text style={styles.checkLabel}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    style={[styles.uploadButton, (!checklistState.documentsReviewed || !checklistState.termsAgreed) && styles.uploadButtonDisabled]}
                    onPress={submitChecklist}
                    disabled={submittingChecklist || !checklistState.documentsReviewed || !checklistState.termsAgreed}
                  >
                    <Text style={styles.uploadButtonText}>{submittingChecklist ? 'Submitting...' : checklist ? 'Update Checklist' : 'Submit Checklist'}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {/* Status summary for both parties */}
          <View style={styles.gateStatus}>
            <Text style={[styles.gateItem, documents.length > 0 && styles.gateItemDone]}>📄 Documents: {documents.length > 0 ? `${documents.length} uploaded ✓` : 'Pending'}</Text>
            <Text style={[styles.gateItem, checklist?.documents_reviewed && checklist?.terms_agreed && styles.gateItemDone]}>✅ Buyer checklist: {checklist?.documents_reviewed && checklist?.terms_agreed ? 'Complete ✓' : 'Pending'}</Text>
          </View>
        </View>
      )}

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

      {/* Raise Dispute — FUNDED or CONFIRMED, not already DISPUTED */}
      {['FUNDED', 'CONFIRMED'].includes(status) && (isBuyer || isSeller) && (
        <TouchableOpacity
          style={styles.disputeButton}
          onPress={raiseDispute}
          disabled={disputing}
        >
          {disputing
            ? <ActivityIndicator color={colors.warning} />
            : <Text style={styles.disputeButtonText}>⚠️ Raise a Dispute</Text>}
        </TouchableOpacity>
      )}

      {/* Cancel button — only for INITIATED or PENDING_PAYMENT */}}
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

      {/* Payout Summary — shown when COMPLETED */}
      {status === 'COMPLETED' && (() => {
        const amount = parseFloat(deal.amount);
        const isEscrow = deal.deal_type === 'escrow';
        const protectionFee = isEscrow ? Math.round(amount * 0.0085) : 0;
        const vatOnProtection = Math.round(protectionFee * 0.075);
        const buyerComm = Math.round(amount * (isEscrow ? 0.015 : 0.01));
        const vatOnBuyerComm = Math.round(buyerComm * 0.075);
        const sellerComm = Math.round(amount * (isEscrow ? 0.03 : 0.02));
        const vatOnSellerComm = Math.round(sellerComm * 0.075);
        const sellerReceives = amount - sellerComm - vatOnSellerComm;
        return (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>💰 Payout Summary</Text>
            {isBuyer && (
              <View>
                <Text style={styles.payoutLabel}>Total you paid</Text>
                <Text style={styles.payoutValue}>₦{(amount + protectionFee + vatOnProtection + buyerComm + vatOnBuyerComm).toLocaleString()}</Text>
                <View style={styles.payoutBreakdown}>
                  <Text style={styles.payoutItem}>Property: ₦{amount.toLocaleString()}</Text>
                  {isEscrow && <Text style={styles.payoutItem}>Fund protection (0.85%): ₦{protectionFee.toLocaleString()}</Text>}
                  {isEscrow && <Text style={styles.payoutItem}>VAT on protection: ₦{vatOnProtection.toLocaleString()}</Text>}
                  <Text style={styles.payoutItem}>Platform fee ({isEscrow ? '1.5%' : '1%'}): ₦{buyerComm.toLocaleString()}</Text>
                  <Text style={styles.payoutItem}>VAT on fee: ₦{vatOnBuyerComm.toLocaleString()}</Text>
                </View>
              </View>
            )}
            {isSeller && (
              <View>
                <Text style={styles.payoutLabel}>You will receive</Text>
                <Text style={[styles.payoutValue, { color: colors.accent }]}>₦{sellerReceives.toLocaleString()}</Text>
                <Text style={styles.payoutNote}>Expected within 24 hours to your registered bank account.</Text>
                <View style={styles.payoutBreakdown}>
                  <Text style={styles.payoutItem}>Deal amount: ₦{amount.toLocaleString()}</Text>
                  <Text style={styles.payoutItem}>Platform commission ({isEscrow ? '3%' : '2%'}): -₦{sellerComm.toLocaleString()}</Text>
                  <Text style={styles.payoutItem}>VAT on commission: -₦{vatOnSellerComm.toLocaleString()}</Text>
                </View>
              </View>
            )}
          </View>
        );
      })()}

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
  disputeButton: { marginHorizontal: spacing.xl, marginBottom: spacing.sm, paddingVertical: spacing.md, borderRadius: borderRadius.md, alignItems: 'center', borderWidth: 1, borderColor: colors.warning, backgroundColor: colors.warning + '10' },
  disputeButtonText: { color: colors.warning, fontSize: 14, fontWeight: '600' },
  cancelButton: { marginHorizontal: spacing.xl, marginBottom: spacing.md, paddingVertical: spacing.md, alignItems: 'center' },
  cancelButtonText: { color: colors.error, fontSize: 14, fontWeight: '600' },
  reviewButton: { margin: spacing.xl, marginTop: 0, backgroundColor: colors.secondary + '20', paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center', borderWidth: 1, borderColor: colors.secondary },
  reviewButtonText: { color: colors.secondary, fontSize: 15, fontWeight: '700' },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary + '12', padding: spacing.md, paddingHorizontal: spacing.xl, gap: spacing.md },
  pendingBannerText: { flex: 1, fontSize: 13, color: colors.primary, fontWeight: '500' },
  pendingRefresh: { fontSize: 13, color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  docsSection: { marginBottom: spacing.md },
  docsSectionLabel: { fontSize: 14, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  docRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  docIcon: { fontSize: 18, marginRight: spacing.sm },
  docLabel: { fontSize: 14, color: colors.text.primary, flex: 1 },
  uploadButton: { backgroundColor: colors.primary, paddingVertical: spacing.md, borderRadius: borderRadius.sm, alignItems: 'center', marginTop: spacing.md },
  uploadButtonDisabled: { backgroundColor: colors.gray[400] },
  uploadButtonText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  docsHint: { fontSize: 13, color: colors.text.secondary, fontStyle: 'italic', marginTop: spacing.sm, lineHeight: 18 },
  checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  checkbox: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: colors.border, marginRight: spacing.md, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkmark: { color: colors.surface, fontSize: 13, fontWeight: '700' },
  checkLabel: { fontSize: 14, color: colors.text.primary, flex: 1, lineHeight: 20 },
  gateStatus: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  gateItem: { fontSize: 13, color: colors.text.secondary, marginBottom: spacing.xs },
  gateItemDone: { color: colors.accent, fontWeight: '600' },
  payoutLabel: { fontSize: 13, color: colors.text.secondary, marginBottom: 4 },
  payoutValue: { fontSize: 24, fontWeight: '700', color: colors.primary, marginBottom: spacing.sm },
  payoutNote: { fontSize: 13, color: colors.accent, fontWeight: '600', marginBottom: spacing.sm },
  payoutBreakdown: { backgroundColor: colors.gray[100], borderRadius: borderRadius.sm, padding: spacing.md, marginTop: spacing.sm },
  payoutItem: { fontSize: 12, color: colors.text.secondary, marginBottom: spacing.xs },
});
