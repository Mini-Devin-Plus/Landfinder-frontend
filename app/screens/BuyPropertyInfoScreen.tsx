import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Property, BuyOffer } from '../types/database';
import { BuyPropertyService } from '../shared/services/MockServices';
import { useUser } from '../context/UserContext';
import { colors, borderRadius, spacing } from '../theme/colors';

interface Props {
  route?: {
    params?: {
      property: Property;
    };
  };
  navigation: any;
}

export default function BuyPropertyInfoScreen({ route, navigation }: Props) {
  const property = route?.params?.property;
  const { currentUser } = useUser();
  const [offers, setOffers] = useState<BuyOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [makingOffer, setMakingOffer] = useState(false);

  useEffect(() => {
    loadOffers();
  }, []);

  const loadOffers = async () => {
    if (!property) {
      setLoading(false);
      return;
    }
    
    try {
      const offersData = await BuyPropertyService.getOffersByProperty(property.id);
      setOffers(offersData);
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoading(false);
    }
  };

  const makeOffer = async () => {
    if (!property || !currentUser) return;
    
    setMakingOffer(true);
    try {
      const offerAmount = property.price * 0.95; // 5% below asking price
      
      const newOffer = await BuyPropertyService.makeOffer(currentUser.id, property.id, offerAmount);
      setOffers(prev => [newOffer, ...prev]);
      
      Alert.alert(
        'Offer Submitted',
        `Your offer of ₦${offerAmount.toLocaleString()} has been submitted successfully.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error making offer:', error);
      Alert.alert('Error', 'Failed to submit offer. Please try again.');
    } finally {
      setMakingOffer(false);
    }
  };

  const getEscrowStatusColor = (status: string) => {
    switch (status) {
      case 'Deposited': return colors.success;
      case 'Pending': return colors.warning;
      case 'Released': return colors.primary;
      case 'Refunded': return colors.error;
      default: return colors.gray[500];
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading property offers...</Text>
      </View>
    );
  }
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Buy Property Safely</Text>
        <Text style={styles.subtitle}>
          {property ? `Secure purchase for ${property.title}` : 'Secure property transactions with escrow protection and verified documents'}
        </Text>
        {property && property.verifiedStatus === 'Verified' && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Verified Property</Text>
          </View>
        )}
      </View>

      {/* Existing Offers */}
      {offers.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Offers ({offers.length})</Text>
          {offers.map((offer) => (
            <View key={offer.id} style={styles.offerCard}>
              <View style={styles.offerHeader}>
                <Text style={styles.offerAmount}>₦{offer.offerAmount.toLocaleString()}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getEscrowStatusColor(offer.escrowStatus) }]}>
                  <Text style={styles.statusText}>{offer.escrowStatus}</Text>
                </View>
              </View>
              <Text style={styles.offerDate}>
                Submitted: {offer.createdAt.toLocaleDateString()}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* How it Works */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>How buying works</Text>
        
        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Make an offer</Text>
            <Text style={styles.stepDescription}>Submit your offer with initial deposit</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Funds held in escrow</Text>
            <Text style={styles.stepDescription}>Your money is safely held until transaction completes</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Documents verified</Text>
            <Text style={styles.stepDescription}>All property documents are thoroughly verified</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>4</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Keys handed over</Text>
            <Text style={styles.stepDescription}>Receive your keys and property ownership documents</Text>
          </View>
        </View>
      </View>

      {/* Trust Section */}
      <View style={styles.trustSection}>
        <Text style={styles.trustTitle}>Why buy through Landfinder?</Text>
        
        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>🛡️</Text>
          <View style={styles.trustContent}>
            <Text style={styles.trustItemTitle}>No advance-fee scams</Text>
            <Text style={styles.trustItemText}>Your money is protected in escrow until completion</Text>
          </View>
        </View>

        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>✅</Text>
          <View style={styles.trustContent}>
            <Text style={styles.trustItemTitle}>Secure transactions</Text>
            <Text style={styles.trustItemText}>All documents verified by legal experts</Text>
          </View>
        </View>

        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>🏠</Text>
          <View style={styles.trustContent}>
            <Text style={styles.trustItemTitle}>Verified properties only</Text>
            <Text style={styles.trustItemText}>Every property is inspected and verified</Text>
          </View>
        </View>

        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>📞</Text>
          <View style={styles.trustContent}>
            <Text style={styles.trustItemTitle}>24/7 support</Text>
            <Text style={styles.trustItemText}>Expert guidance throughout the process</Text>
          </View>
        </View>
      </View>

      {/* CTA Button */}
      <View style={styles.ctaSection}>
        <TouchableOpacity 
          style={[styles.ctaButton, makingOffer && styles.ctaButtonDisabled]}
          onPress={makeOffer}
          disabled={makingOffer || !property}
        >
          <Text style={styles.ctaButtonText}>
            {makingOffer ? 'Submitting Offer...' : 'Make an Offer'}
          </Text>
        </TouchableOpacity>
        {property && (
          <Text style={styles.priceHint}>
            Property asking price: ₦{property.price.toLocaleString()}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  header: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  verifiedBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  verifiedText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.gray[50],
    borderRadius: borderRadius.lg,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  stepNumberText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  stepDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  trustSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  trustTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.gray[50],
    borderRadius: borderRadius.lg,
  },
  trustIcon: {
    fontSize: 24,
    marginRight: spacing.lg,
  },
  trustContent: {
    flex: 1,
  },
  trustItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  trustItemText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  ctaSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  ctaButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  ctaButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  ctaButtonDisabled: {
    backgroundColor: colors.gray[400],
  },
  priceHint: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  offerCard: {
    backgroundColor: colors.gray[50],
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  offerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  offerAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  offerDate: {
    fontSize: 14,
    color: colors.text.secondary,
  },
});
