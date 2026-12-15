import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { FeatureFlagService } from '../shared/services/FeatureFlagService';
import { MVPComplianceNotice } from './MVPComplianceNotice';

interface MVPDealTypeSelectorProps {
  onDealTypeSelected: (dealType: 'escrow' | 'standard') => void;
  onCancel?: () => void;
}

export const MVPDealTypeSelector: React.FC<MVPDealTypeSelectorProps> = ({
  onDealTypeSelected,
  onCancel
}) => {
  const [showStandardWarning, setShowStandardWarning] = useState(false);
  const [selectedType, setSelectedType] = useState<'escrow' | 'standard' | null>(null);
  const [showComplianceNotice, setShowComplianceNotice] = useState(true);

  const handleEscrowSelect = () => {
    // Escrow is the recommended default - no additional warnings needed
    onDealTypeSelected('escrow');
  };

  const handleStandardSelect = () => {
    // Standard deals require explicit acknowledgment
    setSelectedType('standard');
    setShowStandardWarning(true);
  };

  const confirmStandardDeal = () => {
    Alert.alert(
      'Confirm Standard Deal',
      'You are choosing a Standard Deal with lower protection. Are you sure you want to proceed?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Proceed', 
          style: 'destructive',
          onPress: () => onDealTypeSelected('standard')
        }
      ]
    );
  };

  // Check if deal creation is enabled
  const featureCheck = FeatureFlagService.validateFeatureAccess('deal_creation');
  if (!featureCheck.allowed) {
    return (
      <View style={styles.container}>
        <View style={styles.disabledContainer}>
          <Text style={styles.disabledTitle}>Deal Creation Temporarily Unavailable</Text>
          <Text style={styles.disabledMessage}>{featureCheck.reason}</Text>
          {onCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>Go Back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose Deal Type</Text>
      <Text style={styles.subtitle}>Select the protection level for your transaction</Text>

      {/* Compliance Notice */}
      {showComplianceNotice && (
        <MVPComplianceNotice 
          type="escrow_vs_standard" 
          onDismiss={() => setShowComplianceNotice(false)}
        />
      )}

      {/* Escrow Deal Option (Recommended) */}
      <TouchableOpacity style={styles.dealOption} onPress={handleEscrowSelect}>
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>🔒 Escrow Deal</Text>
          <View style={styles.recommendedBadge}>
            <Text style={styles.recommendedText}>RECOMMENDED</Text>
          </View>
        </View>
        <Text style={styles.dealDescription}>
          Funds held securely by Landfinder until both parties confirm completion
        </Text>
        <View style={styles.dealFeatures}>
          <Text style={styles.featureText}>✅ Maximum protection</Text>
          <Text style={styles.featureText}>✅ Dispute resolution</Text>
          <Text style={styles.featureText}>✅ Automatic refunds</Text>
          <Text style={styles.featureText}>✅ Full audit trail</Text>
        </View>
        <Text style={styles.feeText}>Commission: 3% total (1.5% buyer + 1.5% seller)</Text>
      </TouchableOpacity>

      {/* Standard Deal Option */}
      <TouchableOpacity style={styles.dealOption} onPress={handleStandardSelect}>
        <View style={styles.dealHeader}>
          <Text style={styles.dealTitle}>🤝 Standard Deal</Text>
          <View style={styles.warningBadge}>
            <Text style={styles.warningText}>LOWER PROTECTION</Text>
          </View>
        </View>
        <Text style={styles.dealDescription}>
          Direct agreement between parties with basic oversight
        </Text>
        <View style={styles.dealFeatures}>
          <Text style={styles.featureText}>✅ Basic audit trail</Text>
          <Text style={styles.featureText}>✅ Admin monitoring</Text>
          <Text style={styles.featureText}>⚠️ Limited dispute resolution</Text>
          <Text style={styles.featureText}>⚠️ No automatic refunds</Text>
        </View>
        <Text style={styles.feeText}>Commission: 3% total</Text>
      </TouchableOpacity>

      {/* Standard Deal Warning Modal */}
      {showStandardWarning && (
        <View style={styles.warningOverlay}>
          <View style={styles.warningModal}>
            <Text style={styles.warningTitle}>⚠️ Standard Deal Warning</Text>
            <Text style={styles.warningMessage}>
              Standard deals offer less protection than escrow deals. You will not have:
              {'\n'}• Funds held in escrow
              {'\n'}• Automatic dispute resolution
              {'\n'}• Guaranteed refunds
              {'\n'}• Advanced fraud protection
            </Text>
            <View style={styles.warningActions}>
              <TouchableOpacity 
                style={styles.backToEscrowButton} 
                onPress={() => {
                  setShowStandardWarning(false);
                  handleEscrowSelect();
                }}
              >
                <Text style={styles.backToEscrowText}>Choose Escrow Instead</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.proceedButton} 
                onPress={confirmStandardDeal}
              >
                <Text style={styles.proceedText}>I Understand, Proceed</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {onCancel && (
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  dealOption: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  dealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dealTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  recommendedBadge: {
    backgroundColor: '#28a745',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  recommendedText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  warningBadge: {
    backgroundColor: '#ffc107',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  warningText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  dealDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  dealFeatures: {
    marginBottom: 12,
  },
  featureText: {
    fontSize: 12,
    color: '#555',
    marginBottom: 4,
  },
  feeText: {
    fontSize: 12,
    color: '#007bff',
    fontWeight: '500',
  },
  warningOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  warningModal: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 12,
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    color: '#dc3545',
  },
  warningMessage: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  warningActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  backToEscrowButton: {
    flex: 1,
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  backToEscrowText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
  },
  proceedButton: {
    flex: 1,
    backgroundColor: '#dc3545',
    padding: 12,
    borderRadius: 6,
    marginLeft: 8,
  },
  proceedText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
  },
  cancelButton: {
    marginTop: 16,
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  cancelButtonText: {
    textAlign: 'center',
    color: '#666',
  },
  disabledContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  disabledTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 16,
  },
  disabledMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
});
