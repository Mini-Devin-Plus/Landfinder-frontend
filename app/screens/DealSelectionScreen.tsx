import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Modal, ActivityIndicator, Linking, Platform, AppState
} from 'react-native';
import { useUser } from '../context/UserContext';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = {
  navigation: any;
  route: {
    params: {
      propertyId: string;
      propertyTitle: string;
      propertyPrice: number;
      sellerId: string;
    };
  };
};

export default function DealSelectionScreen({ navigation, route }: Props) {
  const { user } = useUser();
  const { propertyId, propertyTitle, propertyPrice, sellerId } = route.params;
  const [selectedDeal, setSelectedDeal] = useState<'escrow' | 'standard'>('escrow');
  const [showStandardModal, setShowStandardModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [kycVerified, setKycVerified] = useState<boolean | null>(null);
  const [sellerHasBank, setSellerHasBank] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const [pendingDealId, setPendingDealId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef(AppState.currentState);

  const PROTECTION_RATE = 0.0085;
  const BUYER_COMM_RATE = 0.015;
  const STD_BUYER_RATE = 0.01;
  const VAT = 0.075;

  const protectionFee = Math.round(propertyPrice * PROTECTION_RATE);
  const vatOnProtection = Math.round(protectionFee * VAT);
  const buyerComm = Math.round(propertyPrice * BUYER_COMM_RATE);
  const vatOnBuyerComm = Math.round(buyerComm * VAT);
  const escrowTotal = propertyPrice + protectionFee + vatOnProtection;

  const stdBuyerComm = Math.round(propertyPrice * STD_BUYER_RATE);
  const vatOnStdBuyerComm = Math.round(stdBuyerComm * VAT);
  const standardTotal = propertyPrice + stdBuyerComm + vatOnStdBuyerComm;

  useEffect(() => {
    (async () => {
      try {
        const token = await storage.getItem('sessionToken');
        const [kycData, bankCheck] = await Promise.all([
          api.get<any>('/kyc/status', token || undefined),
          api.get<any>(`/bank-accounts/check/${sellerId}`, token || undefined),
        ]);
        setKycVerified(kycData.verificationStatus === 'Verified');
        setSellerHasBank(bankCheck.hasAccount);
      } catch {
        setKycVerified(false);
        setSellerHasBank(true); // fail open so buyer isn't blocked by network error
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active' && pendingDealId) {
        checkPaymentStatus(pendingDealId);
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [pendingDealId]);

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const checkPaymentStatus = async (dealId: string) => {
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.get<any>(`/deals/verify-payment?dealId=${dealId}`, token || undefined);
      if (data.status === 'FUNDED') {
        if (pollRef.current) clearInterval(pollRef.current);
        setAwaitingPayment(false);
        setPendingDealId(null);
        navigation.navigate('DealStatus', { dealId });
      }
    } catch {}
  };

  const startPolling = (dealId: string) => {
    setPendingDealId(dealId);
    setAwaitingPayment(true);
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      await checkPaymentStatus(dealId);
      if (attempts >= 120) {
        clearInterval(pollRef.current!);
        setAwaitingPayment(false);
        navigation.navigate('DealStatus', { dealId });
      }
    }, 5000);
  };

  const handleProceed = () => {
    if (!user) { Alert.alert('Error', 'Please log in to proceed'); return; }
    if (!kycVerified) {
      Alert.alert(
        'Identity Verification Required',
        'You must verify your identity before creating a deal. This protects both parties.',
        [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Verify Now', onPress: () => navigation.navigate('KYCConsent') },
        ]
      );
      return;
    }
    if (selectedDeal === 'standard') { setShowStandardModal(true); return; }
    createDeal('escrow');
  };

  const createDeal = async (dealType: 'escrow' | 'standard') => {
    setLoading(true);
    setShowStandardModal(false);
    try {
      const token = await storage.getItem('sessionToken');
      const data = await api.post<any>('/deals', {
        propertyId,
        sellerId,
        dealType,
        amount: propertyPrice.toString(),
      }, token || undefined);

      const deal = data.deal;

      if (dealType === 'escrow') {
        const paymentData = await api.post<any>('/deals/initiate-payment', {
          dealId: deal.id,
        }, token || undefined);

        if (paymentData.paymentLink) {
          await Linking.openURL(paymentData.paymentLink);
          setLoading(false);
          startPolling(deal.id);
        } else {
          navigation.navigate('DealStatus', { dealId: deal.id });
        }
      } else {
        Alert.alert(
          'Standard Deal Created',
          'Your deal has been recorded. Funds transfer directly between parties.',
          [{ text: 'View Deal', onPress: () => navigation.navigate('DealStatus', { dealId: deal.id }) }]
        );
      }
    } catch (error: any) {
      if (error.message?.includes('bank_account_required') || error.message?.includes('bank account')) {
        Alert.alert(
          'Seller Bank Account Missing',
          'The seller has not registered their bank account yet. Please contact the seller to add their bank details before proceeding.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', error.message || 'Failed to create deal. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <View style={styles.awaitingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.awaitingDesc}>Checking deal eligibility...</Text>
      </View>
    );
  }

  if (sellerHasBank === false) {
    return (
      <View style={styles.awaitingContainer}>
        <Text style={{ fontSize: 48, marginBottom: spacing.lg }}>🏦</Text>
        <Text style={styles.awaitingTitle}>Seller Not Ready</Text>
        <Text style={styles.awaitingDesc}>
          This seller has not registered their bank account yet. They must add their bank details before a deal can be created.
        </Text>
        <Text style={styles.awaitingDesc}>
          Please contact the seller via chat and ask them to add their bank account in the app.
        </Text>
        <TouchableOpacity
          style={styles.awaitingCheck}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.awaitingCheckText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (awaitingPayment && pendingDealId) {
    return (
      <View style={styles.awaitingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.awaitingTitle}>Waiting for Payment</Text>
        <Text style={styles.awaitingDesc}>
          Complete the payment in your browser. This screen will update automatically.
        </Text>
        <TouchableOpacity style={styles.awaitingCheck} onPress={() => checkPaymentStatus(pendingDealId)}>
          <Text style={styles.awaitingCheckText}>I've paid — check now</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => {
          if (pollRef.current) clearInterval(pollRef.current);
          navigation.navigate('DealStatus', { dealId: pendingDealId });
        }}>
          <Text style={styles.awaitingSkip}>View deal status instead</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Deal Type</Text>
        <Text style={styles.subtitle}>Select how you want to complete this transaction</Text>
      </View>

      <View style={styles.propertyInfo}>
        <Text style={styles.propertyTitle} numberOfLines={2}>{propertyTitle}</Text>
        <Text style={styles.propertyPrice}>₦{propertyPrice.toLocaleString()}</Text>
      </View>

      {/* Escrow Deal */}
      <TouchableOpacity
        style={[styles.dealOption, selectedDeal === 'escrow' && styles.selectedDeal]}
        onPress={() => setSelectedDeal('escrow')}
        activeOpacity={0.8}
      >
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>Fund Protection Deal</Text>
          <View style={styles.recommendedBadge}>
            <Text style={styles.recommendedText}>RECOMMENDED</Text>
          </View>
        </View>
        <Text style={styles.dealDescription}>
          Your funds are held securely until all conditions are met
        </Text>
        <View style={styles.feeBreakdown}>
          <Text style={styles.feeTitle}>Fee Breakdown:</Text>
          <Text style={styles.feeItem}>Property Price: ₦{propertyPrice.toLocaleString()}</Text>
          <Text style={styles.feeItem}>Fund Protection (0.85%): ₦{protectionFee.toLocaleString()}</Text>
          <Text style={styles.feeItem}>VAT on protection (7.5%): ₦{vatOnProtection.toLocaleString()}</Text>
          <Text style={styles.totalFee}>Pay Now: ₦{escrowTotal.toLocaleString()}</Text>
          <Text style={styles.feeNote}>+ ₦{(buyerComm + vatOnBuyerComm).toLocaleString()} platform fee deducted on completion</Text>
        </View>
        <View style={styles.features}>
          <Text style={styles.featureItem}>✓ Funds held securely by Flutterwave</Text>
          <Text style={styles.featureItem}>✓ 25 business day protection period</Text>
          <Text style={styles.featureItem}>✓ Document & inspection verification</Text>
          <Text style={styles.featureItem}>✓ Full dispute resolution</Text>
        </View>
      </TouchableOpacity>

      {/* Standard Deal */}
      <TouchableOpacity
        style={[styles.dealOption, selectedDeal === 'standard' && styles.selectedDeal]}
        onPress={() => setSelectedDeal('standard')}
        activeOpacity={0.8}
      >
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>Standard Deal</Text>
        </View>
        <Text style={styles.dealDescription}>
          Funds transfer directly with limited protection
        </Text>
        <View style={styles.feeBreakdown}>
          <Text style={styles.feeTitle}>Fee Breakdown:</Text>
          <Text style={styles.feeItem}>Property Price: ₦{propertyPrice.toLocaleString()}</Text>
          <Text style={styles.feeItem}>Platform fee (1%): ₦{stdBuyerComm.toLocaleString()}</Text>
          <Text style={styles.feeItem}>VAT (7.5%): ₦{vatOnStdBuyerComm.toLocaleString()}</Text>
          <Text style={styles.totalFee}>Total You Pay: ₦{standardTotal.toLocaleString()}</Text>
        </View>
        <View style={styles.features}>
          <Text style={styles.featureItem}>✓ Lower fees (no protection fee)</Text>
          <Text style={styles.featureItem}>✓ 30-minute cooling-off period</Text>
          <Text style={styles.featureItem}>⚠ Limited dispute options</Text>
          <Text style={styles.featureItem}>⚠ Refunds only for proven fraud</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.proceedButton, loading && styles.proceedButtonDisabled]}
        onPress={handleProceed}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color={colors.surface} />
          : <Text style={styles.proceedButtonText}>
              Proceed with {selectedDeal === 'escrow' ? 'Fund Protection' : 'Standard'} Deal
            </Text>
        }
      </TouchableOpacity>

      {/* Standard Deal Acknowledgment Modal */}
      <Modal visible={showStandardModal} transparent animationType="slide" onRequestClose={() => setShowStandardModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Standard Deal Acknowledgment</Text>
            <Text style={styles.modalText}>
              I understand this is a Standard Deal. Funds transfer directly between parties after the cooling-off period.
              Landfinder records the transaction but does not hold funds. Disputes are limited to fraud cases only.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelButton} onPress={() => setShowStandardModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmButton} onPress={() => createDeal('standard')} disabled={loading}>
                <Text style={styles.modalConfirmText}>{loading ? 'Processing...' : 'I Acknowledge'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.xl, backgroundColor: colors.surface, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.sm },
  subtitle: { fontSize: 16, color: colors.text.secondary, textAlign: 'center' },
  propertyInfo: { padding: spacing.xl, backgroundColor: colors.surface, marginTop: spacing.sm, alignItems: 'center' },
  propertyTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.xs, textAlign: 'center' },
  propertyPrice: { fontSize: 24, fontWeight: '700', color: colors.accent },
  dealOption: { margin: spacing.lg, padding: spacing.xl, backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 2, borderColor: colors.border },
  selectedDeal: { borderColor: colors.accent, backgroundColor: colors.accent + '08' },
  dealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  dealTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary },
  recommendedBadge: { backgroundColor: colors.accent, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  recommendedText: { color: colors.surface, fontSize: 10, fontWeight: '700' },
  dealDescription: { fontSize: 14, color: colors.text.secondary, marginBottom: spacing.lg },
  feeBreakdown: { backgroundColor: colors.gray[100], padding: spacing.md, borderRadius: borderRadius.sm, marginBottom: spacing.lg },
  feeTitle: { fontSize: 14, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  feeItem: { fontSize: 12, color: colors.text.secondary, marginBottom: spacing.xs },
  totalFee: { fontSize: 14, fontWeight: '700', color: colors.text.primary, marginTop: spacing.xs },
  feeNote: { fontSize: 11, color: colors.text.secondary, marginTop: spacing.xs, fontStyle: 'italic' },
  features: { marginTop: spacing.md },
  featureItem: { fontSize: 12, color: colors.text.primary, marginBottom: spacing.xs },
  proceedButton: { margin: spacing.xl, backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.sm, alignItems: 'center' },
  proceedButtonDisabled: { backgroundColor: colors.gray[400] },
  proceedButtonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.surface, margin: spacing.xl, padding: spacing.xl, borderRadius: borderRadius.lg },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.md },
  modalText: { fontSize: 14, color: colors.text.secondary, lineHeight: 20, marginBottom: spacing.xl },
  modalButtons: { flexDirection: 'row', gap: spacing.md },
  modalCancelButton: { flex: 1, paddingVertical: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, alignItems: 'center' },
  modalCancelText: { color: colors.text.secondary, fontSize: 14, fontWeight: '600' },
  modalConfirmButton: { flex: 1, paddingVertical: spacing.md, backgroundColor: colors.accent, borderRadius: borderRadius.sm, alignItems: 'center' },
  modalConfirmText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  awaitingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, padding: spacing.xxxl, gap: spacing.lg },
  awaitingTitle: { fontSize: 22, fontWeight: '700', color: colors.text.primary },
  awaitingDesc: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', lineHeight: 22 },
  awaitingCheck: { backgroundColor: colors.primary, paddingVertical: spacing.lg, paddingHorizontal: spacing.xxxl, borderRadius: borderRadius.md, marginTop: spacing.md },
  awaitingCheckText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  awaitingSkip: { color: colors.text.secondary, fontSize: 14, marginTop: spacing.md, textDecorationLine: 'underline' },
});
