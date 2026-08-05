import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useUser } from '../context/UserContext';
import { SubscriptionService, SubscriptionPlan } from '../services/SubscriptionService';
import { CommissionService } from '../services/CommissionService';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { colors, spacing, borderRadius } from '../theme/colors';

type Props = {
  navigation: any;
};

export default function SubscriptionScreen({ navigation }: Props) {
  const { currentUser } = useUser();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      const userPlans = await SubscriptionService.getPlansByRole(currentUser.role);
      setPlans(userPlans);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    if (!currentUser) return;

    const plan = plans.find(p => p.id === planId);
    if (!plan) return;

    // Show payment confirmation
    Alert.alert(
      'Confirm Payment',
      `You are about to pay ₦${plan.price.toLocaleString()} for ${plan.name}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Pay Now',
          onPress: async () => {
            setSubscribing(planId);
            try {
              await SubscriptionService.startSubscription(currentUser.id, planId);
              
              Alert.alert(
                'Payment Confirmed (Test Mode)',
                'Your subscription is now active. You can start listing properties.',
                [
                  { 
                    text: 'OK', 
                    onPress: () => navigation.goBack() 
                  }
                ]
              );
            } catch (error) {
              Alert.alert('Payment Intent Failed', 'Unable to process payment intent. Please try again.');
            } finally {
              setSubscribing(null);
            }
          }
        }
      ]
    );
  };

  const calculateSavings = (plan: SubscriptionPlan): number => {
    const monthlyPlan = plans.find(p => p.duration === 1);
    if (!monthlyPlan || plan.duration === 1) return 0;
    
    const totalMonthlyPrice = monthlyPlan.price * plan.duration;
    return totalMonthlyPrice - plan.price;
  };

  const getBestValuePlan = (): string | null => {
    const yearlyPlan = plans.find(p => p.duration === 12);
    return yearlyPlan?.id || null;
  };

  if (!currentUser || !RoleCapabilities.requiresActiveSubscription(currentUser.role)) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>No Subscription Required</Text>
        <Text style={styles.errorText}>
          {currentUser?.role}s don't need a subscription to use VerifyHome.
        </Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.loadingText}>Loading subscription plans...</Text>
      </View>
    );
  }

  const bestValuePlanId = getBestValuePlan();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Plan</Text>
        <Text style={styles.subtitle}>
          Subscribe to list properties on VerifyHome as a {currentUser.role}
        </Text>
      </View>

      <View style={styles.plansContainer}>
        {plans.map((plan) => {
          const savings = calculateSavings(plan);
          const isBestValue = plan.id === bestValuePlanId;
          const isSubscribing = subscribing === plan.id;

          return (
            <View key={plan.id} style={[styles.planCard, isBestValue && styles.bestValueCard]}>
              {isBestValue && (
                <View style={styles.bestValueBadge}>
                  <Text style={styles.bestValueText}>BEST VALUE</Text>
                </View>
              )}
              
              <View style={styles.planHeader}>
                <Text style={styles.planDuration}>
                  {plan.duration} Month{plan.duration > 1 ? 's' : ''}
                </Text>
                <Text style={styles.planPrice}>₦{plan.price.toLocaleString()}</Text>
                <Text style={styles.planPricePerMonth}>
                  ₦{Math.round(plan.price / plan.duration).toLocaleString()}/month
                </Text>
              </View>

              {savings > 0 && (
                <View style={styles.savingsContainer}>
                  <Text style={styles.savingsText}>
                    Save ₦{savings.toLocaleString()}
                  </Text>
                </View>
              )}

              <View style={styles.planFeatures}>
                <Text style={styles.featureText}>✓ Unlimited property listings</Text>
                <Text style={styles.featureText}>✓ Verified badge</Text>
                <Text style={styles.featureText}>✓ Priority support</Text>
                <Text style={styles.featureText}>✓ Analytics dashboard</Text>
              </View>

              {/* Commission Display - Informational Only */}
              <View style={styles.commissionInfo}>
                <Text style={styles.commissionText}>
                  {(() => {
                    try {
                      const commission = CommissionService.calculateSubscriptionCommission(plan.price);
                      return CommissionService.formatCommissionDisplay(commission);
                    } catch {
                      return 'Final settlement handled by payment provider';
                    }
                  })()} 
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.subscribeButton,
                  isBestValue && styles.bestValueButton,
                  isSubscribing && styles.subscribingButton
                ]}
                onPress={() => handleSubscribe(plan.id)}
                disabled={isSubscribing}
              >
                <Text style={[
                  styles.subscribeButtonText,
                  isBestValue && styles.bestValueButtonText
                ]}>
                  {isSubscribing ? 'Processing...' : 'Subscribe'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          All subscriptions include a 7-day money-back guarantee
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
  },
  backButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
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
    lineHeight: 24,
  },
  plansContainer: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  planCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 2,
    borderColor: colors.gray[200],
    position: 'relative',
  },
  bestValueCard: {
    borderColor: colors.success,
    backgroundColor: colors.success + '05',
  },
  bestValueBadge: {
    position: 'absolute',
    top: -10,
    left: spacing.xl,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  bestValueText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  planDuration: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  planPrice: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.success,
    marginBottom: spacing.xs,
  },
  planPricePerMonth: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  savingsContainer: {
    backgroundColor: colors.warning + '20',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  savingsText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.warning,
  },
  planFeatures: {
    marginBottom: spacing.lg,
  },
  featureText: {
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  subscribeButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  bestValueButton: {
    backgroundColor: colors.success,
  },
  subscribingButton: {
    backgroundColor: colors.gray[400],
  },
  subscribeButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  bestValueButtonText: {
    color: colors.surface,
  },
  footer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  commissionInfo: {
    backgroundColor: colors.gray[100],
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  commissionText: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});