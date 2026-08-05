import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useUser } from '../context/UserContext';
import { EscrowService } from '../services/EscrowService';
import { CommissionService } from '../services/CommissionService';
import { colors, spacing, borderRadius } from '../theme/colors';

type Props = {
  navigation: any;
  route: {
    params: {
      property: any;
      sellerId: string;
    };
  };
};

export default function DealSelectionScreen({ navigation, route }: Props) {
  const { currentUser } = useUser();
  const { property, sellerId } = route.params;
  const [selectedDeal, setSelectedDeal] = useState<'escrow' | 'standard'>('escrow');
  const [showStandardModal, setShowStandardModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const escrowCommission = CommissionService.calculateEscrowCommission(property.price);
  const standardCommission = CommissionService.calculateStandardDealCommission(property.price);

  const handleDealSelection = async () => {
    if (!currentUser) {
      Alert.alert('Error', 'Please log in to proceed');
      return;
    }

    if (selectedDeal === 'standard') {
      setShowStandardModal(true);
      return;
    }

    // Proceed with Escrow Deal
    await createEscrowDeal();
  };

  const createEscrowDeal = async () => {
    setLoading(true);
    try {
      const escrowCase = await EscrowService.createEscrowCase(
        currentUser!.id,
        sellerId,
        property.id,
        property.price,
        'escrow'
      );

      // Create deposit payment
      await EscrowService.createDepositPayment(escrowCase.id, escrowCommission.buyerPays);

      Alert.alert(
        'Escrow Deal Created',
        'Your funds are held securely. The seller has 25 business days to complete requirements.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create escrow deal');
    } finally {
      setLoading(false);
    }
  };

  const createStandardDeal = async () => {
    setLoading(true);
    try {
      const standardDeal = await EscrowService.createStandardDeal(
        currentUser!.id,
        sellerId,
        property.id,
        property.price,
        true // buyerAcknowledged
      );

      Alert.alert(
        'Standard Deal Created',
        'Funds will transfer after cooling-off period. Limited dispute options apply.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create standard deal');
    } finally {
      setLoading(false);
      setShowStandardModal(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Deal Type</Text>
        <Text style={styles.subtitle}>Select how you want to complete this transaction</Text>
      </View>

      <View style={styles.propertyInfo}>
        <Text style={styles.propertyTitle}>{property.title}</Text>
        <Text style={styles.propertyPrice}>₦{property.price.toLocaleString()}</Text>
      </View>

      {/* Escrow Deal Option */}
      <TouchableOpacity
        style={[styles.dealOption, selectedDeal === 'escrow' && styles.selectedDeal]}
        onPress={() => setSelectedDeal('escrow')}
      >
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>Escrow Deal (Recommended)</Text>
          <View style={styles.recommendedBadge}>
            <Text style={styles.recommendedText}>RECOMMENDED</Text>
          </View>
        </View>
        
        <Text style={styles.dealDescription}>
          Your funds are held securely until all conditions are met
        </Text>
        
        <View style={styles.feeBreakdown}>
          <Text style={styles.feeTitle}>Fee Breakdown:</Text>
          <Text style={styles.feeItem}>Property Price: ₦{property.price.toLocaleString()}</Text>
          <Text style={styles.feeItem}>Commission (1.5%): ₦{Math.round(property.price * 0.015).toLocaleString()}</Text>
          <Text style={styles.feeItem}>Escrow Fee (0.75%): ₦{Math.round(property.price * 0.0075).toLocaleString()}</Text>
          <Text style={styles.totalFee}>Total You Pay: ₦{escrowCommission.buyerPays.toLocaleString()}</Text>
        </View>

        <View style={styles.features}>
          <Text style={styles.featureItem}>✓ Funds held securely by Flutterwave</Text>
          <Text style={styles.featureItem}>✓ 25 business day protection period</Text>
          <Text style={styles.featureItem}>✓ Document & inspection verification</Text>
          <Text style={styles.featureItem}>✓ Full dispute resolution</Text>
        </View>
      </TouchableOpacity>

      {/* Standard Deal Option */}
      <TouchableOpacity
        style={[styles.dealOption, selectedDeal === 'standard' && styles.selectedDeal]}
        onPress={() => setSelectedDeal('standard')}
      >
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>Standard Deal</Text>
        </View>
        
        <Text style={styles.dealDescription}>
          Funds transfer directly with limited protection
        </Text>
        
        <View style={styles.feeBreakdown}>
          <Text style={styles.feeTitle}>Fee Breakdown:</Text>
          <Text style={styles.feeItem}>Property Price: ₦{property.price.toLocaleString()}</Text>
          <Text style={styles.feeItem}>Commission (1.5%): ₦{Math.round(property.price * 0.015).toLocaleString()}</Text>
          <Text style={styles.totalFee}>Total You Pay: ₦{standardCommission.buyerPays.toLocaleString()}</Text>
        </View>

        <View style={styles.features}>
          <Text style={styles.featureItem}>✓ Lower fees (no escrow fee)</Text>
          <Text style={styles.featureItem}>✓ 30-minute cooling-off period</Text>
          <Text style={styles.featureItem}>⚠ Limited dispute options</Text>
          <Text style={styles.featureItem}>⚠ Refunds only for proven fraud</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.proceedButton, loading && styles.proceedButtonDisabled]}
        onPress={handleDealSelection}
        disabled={loading}
      >
        <Text style={styles.proceedButtonText}>
          {loading ? 'Processing...' : `Proceed with ${selectedDeal === 'escrow' ? 'Escrow' : 'Standard'} Deal`}
        </Text>
      </TouchableOpacity>

      {/* Standard Deal Acknowledgment Modal */}
      <Modal
        visible={showStandardModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStandardModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Standard Deal Acknowledgment</Text>
            <Text style={styles.modalText}>
              I understand this is a Standard Deal. Funds will transfer immediately after cooling-off period. 
              VerifyHome records the transaction but does not hold funds. Disputes are limited to fraud.
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowStandardModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={createStandardDeal}
                disabled={loading}
              >
                <Text style={styles.modalConfirmText}>
                  {loading ? 'Processing...' : 'I Acknowledge'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: spacing.xl,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  propertyInfo: {
    padding: spacing.xl,
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  propertyPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.success,
  },
  dealOption: {
    margin: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.gray[200],
  },
  selectedDeal: {
    borderColor: colors.success,
    backgroundColor: colors.success + '05',
  },
  dealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dealTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  recommendedBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  recommendedText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '700',
  },
  dealDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  feeBreakdown: {
    backgroundColor: colors.gray[100],
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.lg,
  },
  feeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  feeItem: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  totalFee: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.primary,
    marginTop: spacing.xs,
  },
  features: {
    marginTop: spacing.md,
  },
  featureItem: {
    fontSize: 12,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  proceedButton: {
    margin: spacing.xl,
    backgroundColor: colors.success,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  proceedButtonDisabled: {
    backgroundColor: colors.gray[400],
  },
  proceedButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.surface,
    margin: spacing.xl,
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  modalText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  modalCancelText: {
    color: colors.text.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.success,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
});