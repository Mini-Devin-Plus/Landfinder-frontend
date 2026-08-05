import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Property, RentNowPlan } from '../types/database';
import { RentNowService } from '../shared/services/MockServices';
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

export default function RentNowInfoScreen({ route, navigation }: Props) {
  const property = route?.params?.property;
  const { currentUser } = useUser();
  const [rentPlans, setRentPlans] = useState<RentNowPlan[]>([]);
  const [eligibilityStatus, setEligibilityStatus] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingEligibility, setCheckingEligibility] = useState(false);

  useEffect(() => {
    loadRentPlans();
  }, []);

  const loadRentPlans = async () => {
    if (!property) {
      setLoading(false);
      return;
    }
    
    try {
      const plans = await RentNowService.getPlansByProperty(property.id);
      setRentPlans(plans);
    } catch (error) {
      console.error('Error loading rent plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkEligibility = async () => {
    if (!property || !currentUser) return;
    
    setCheckingEligibility(true);
    try {
      const isEligible = await RentNowService.checkEligibility(currentUser.id, property.id);
      setEligibilityStatus(isEligible);
    } catch (error) {
      console.error('Error checking eligibility:', error);
      setEligibilityStatus(false);
    } finally {
      setCheckingEligibility(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading rent plans...</Text>
      </View>
    );
  }
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Pay Small Small Rent</Text>
        <Text style={styles.subtitle}>
          {property ? `Flexible payment plans for ${property.title}` : 'Rent your dream home with flexible payment plans designed for you'}
        </Text>
      </View>

      {/* Available Plans */}
      {rentPlans.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Available Payment Plans</Text>
          {rentPlans.map((plan) => (
            <View key={plan.id} style={styles.planCard}>
              <View style={styles.planHeader}>
                <Text style={styles.planTitle}>{plan.months} Month Plan</Text>
                <Text style={styles.planAmount}>₦{plan.installmentAmount.toLocaleString()}/month</Text>
              </View>
              <Text style={styles.planTotal}>
                Total: ₦{(plan.installmentAmount * plan.months).toLocaleString()}
              </Text>
              {plan.eligibilityRequired && (
                <Text style={styles.planEligibility}>* Eligibility verification required</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Eligibility Status */}
      {eligibilityStatus !== null && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Eligibility Status</Text>
          <View style={[styles.eligibilityCard, eligibilityStatus ? styles.eligibleCard : styles.ineligibleCard]}>
            <Text style={styles.eligibilityIcon}>{eligibilityStatus ? '✓' : '✗'}</Text>
            <Text style={styles.eligibilityText}>
              {eligibilityStatus 
                ? 'You are eligible for RentNow payment plans!' 
                : 'You are not currently eligible. Please contact support for more information.'}
            </Text>
          </View>
        </View>
      )}

      {/* How it Works */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>How it works</Text>
        
        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Choose your plan</Text>
            <Text style={styles.stepDescription}>Select 3 or 6 months payment plan</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Verify eligibility</Text>
            <Text style={styles.stepDescription}>Quick income and identity verification</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Move in</Text>
            <Text style={styles.stepDescription}>Get your keys and move into your new home</Text>
          </View>
        </View>

        <View style={styles.stepCard}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>4</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Pay monthly</Text>
            <Text style={styles.stepDescription}>Convenient monthly payments, no stress</Text>
          </View>
        </View>
      </View>

      {/* Risk Notice */}
      <View style={styles.riskSection}>
        <Text style={styles.riskTitle}>Important Information</Text>
        <View style={styles.riskItem}>
          <Text style={styles.riskIcon}>⚠️</Text>
          <Text style={styles.riskText}>Eligibility verification is required</Text>
        </View>
        <View style={styles.riskItem}>
          <Text style={styles.riskIcon}>⚠️</Text>
          <Text style={styles.riskText}>Late payment penalties apply</Text>
        </View>
        <View style={styles.riskItem}>
          <Text style={styles.riskIcon}>✅</Text>
          <Text style={styles.riskText}>No hidden fees or charges</Text>
        </View>
      </View>

      {/* CTA Button */}
      <View style={styles.ctaSection}>
        <TouchableOpacity 
          style={[styles.ctaButton, checkingEligibility && styles.ctaButtonDisabled]}
          onPress={checkEligibility}
          disabled={checkingEligibility || !property}
        >
          <Text style={styles.ctaButtonText}>
            {checkingEligibility ? 'Checking...' : 'Check Eligibility'}
          </Text>
        </TouchableOpacity>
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
    backgroundColor: colors.success,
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
  riskSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  riskTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  riskIcon: {
    fontSize: 16,
    marginRight: spacing.md,
  },
  riskText: {
    fontSize: 14,
    color: colors.text.primary,
    flex: 1,
  },
  ctaSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  ctaButton: {
    backgroundColor: colors.success,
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
  planCard: {
    backgroundColor: colors.gray[50],
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  planAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.success,
  },
  planTotal: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  planEligibility: {
    fontSize: 12,
    color: colors.warning,
    fontStyle: 'italic',
  },
  eligibilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
  },
  eligibleCard: {
    backgroundColor: colors.success + '10',
    borderColor: colors.success,
  },
  ineligibleCard: {
    backgroundColor: colors.error + '10',
    borderColor: colors.error,
  },
  eligibilityIcon: {
    fontSize: 24,
    marginRight: spacing.md,
    fontWeight: '600',
  },
  eligibilityText: {
    fontSize: 16,
    color: colors.text.primary,
    flex: 1,
    lineHeight: 22,
  },
});