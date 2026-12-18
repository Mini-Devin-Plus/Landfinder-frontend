import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { User, UserSubscription } from '@shared/types/database';
import { useUser } from '../context/UserContext';
import { SubscriptionService } from '@shared/services/MockServices';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { colors, borderRadius, spacing } from '../theme/colors';

export default function ProfileScreen({ navigation }: { navigation: any }) {
  const { user, logout } = useUser();
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedUser, setEditedUser] = useState<Partial<User>>({});
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setEditedUser(user);
      loadSubscription();
    }
  }, [user]);

  const loadSubscription = async () => {
    if (!user || !RoleCapabilities.requiresActiveSubscription(user.role)) {
      setSubscriptionLoading(false);
      return;
    }

    try {
      const userSubscription = await SubscriptionService.getUserSubscription(user.id);
      setSubscription(userSubscription);
    } catch (error) {
      console.error('Error loading subscription:', error);
      setSubscription(null);
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const handleSave = () => {
    // In real app, this would call UserService.updateUser()
    setEditing(false);
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Agent': return colors.primary;
      case 'Buyer': return colors.success;
      case 'Tenant': return colors.warning;
      case 'Seller': return colors.secondary || colors.primary;
      case 'Landlord': return colors.error; // Distinct color for Landlord
      default: return colors.gray[500];
    }
  };

  const getVerificationColor = (status: string) => {
    switch (status) {
      case 'Verified': return colors.success;
      case 'Pending': return colors.warning;
      case 'Rejected': return colors.error;
      default: return colors.gray[500];
    }
  };

  if (!user) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>No user logged in</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.charAt(0)}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) }]}>
          <Text style={styles.roleText}>{user.role}</Text>
        </View>
        <View style={[styles.verificationBadge, { backgroundColor: getVerificationColor(user.verificationStatus) }]}>
          <Text style={styles.verificationText}>{user.verificationStatus}</Text>
        </View>
      </View>

      {/* Profile Information */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile Information</Text>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => editing ? handleSave() : setEditing(true)}
          >
            <Text style={styles.editButtonText}>{editing ? 'Save' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          {editing ? (
            <TextInput
              style={styles.fieldInput}
              value={editedUser.name || ''}
              onChangeText={(text) => setEditedUser(prev => ({ ...prev, name: text }))}
              placeholder="Enter your full name"
            />
          ) : (
            <Text style={styles.fieldValue}>{user.name}</Text>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Email Address</Text>
          {editing ? (
            <TextInput
              style={styles.fieldInput}
              value={editedUser.email || ''}
              onChangeText={(text) => setEditedUser(prev => ({ ...prev, email: text }))}
              placeholder="Enter your email"
              keyboardType="email-address"
            />
          ) : (
            <Text style={styles.fieldValue}>{user.email}</Text>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          {editing ? (
            <TextInput
              style={styles.fieldInput}
              value={editedUser.phone || ''}
              onChangeText={(text) => setEditedUser(prev => ({ ...prev, phone: text }))}
              placeholder="Enter your phone number"
              keyboardType="phone-pad"
            />
          ) : (
            <Text style={styles.fieldValue}>{user.phone}</Text>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Role</Text>
          <Text style={styles.fieldValue}>{user.role}</Text>
        </View>
      </View>

      {/* Verification Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verification Details</Text>
        
        {user.bvn && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>BVN</Text>
            <Text style={styles.fieldValue}>***{user.bvn.slice(-4)}</Text>
          </View>
        )}
        
        {user.nin && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>NIN</Text>
            <Text style={styles.fieldValue}>***{user.nin.slice(-4)}</Text>
          </View>
        )}
        
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Member Since</Text>
          <Text style={styles.fieldValue}>{user.createdAt.toLocaleDateString()}</Text>
        </View>

        {/* Verification Tier */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Verification Tier</Text>
          {(user as any).verificationTier && (user as any).verificationTier !== 'None' ? (
            <View style={styles.tierRow}>
              <Text style={styles.tierBadge}>
                {(user as any).verificationTier === 'Gold' ? '🥇' : (user as any).verificationTier === 'Silver' ? '🥈' : '🥉'}
                {' '}{(user as any).verificationTier} Agent
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('KYCStatus')}>
                <Text style={styles.viewStatusText}>View Status</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.verifyNowButton}
              onPress={() => navigation.navigate('KYCConsent')}
            >
              <Text style={styles.verifyNowText}>Get Verified →</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Subscription Details */}
      {RoleCapabilities.requiresActiveSubscription(user.role) && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Subscription</Text>
            <TouchableOpacity 
              style={styles.manageButton}
              onPress={() => navigation.navigate('Subscription')}
            >
              <Text style={styles.manageButtonText}>Manage</Text>
            </TouchableOpacity>
          </View>
          
          {subscriptionLoading ? (
            <Text style={styles.loadingText}>Loading subscription...</Text>
          ) : subscription ? (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Status</Text>
                <View style={[styles.statusBadge, { backgroundColor: subscription.status === 'active' ? colors.success : colors.error }]}>
                  <Text style={styles.statusText}>{subscription.status.toUpperCase()}</Text>
                </View>
              </View>
              
              {subscription.status === 'active' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Expires On</Text>
                  <Text style={styles.fieldValue}>{subscription.expiryDate.toLocaleDateString()}</Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.noSubscriptionContainer}>
              <Text style={styles.noSubscriptionText}>No active subscription</Text>
              <TouchableOpacity 
                style={styles.subscribeNowButton}
                onPress={() => navigation.navigate('Subscription')}
              >
                <Text style={styles.subscribeNowButtonText}>Subscribe Now</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Logout Section */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.logoutButton, loading && styles.logoutButtonDisabled]}
          onPress={handleLogout}
          disabled={loading}
        >
          <Text style={styles.logoutButtonText}>
            {loading ? 'Logging out...' : 'Logout'}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
  },
  header: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarText: {
    color: colors.surface,
    fontSize: 32,
    fontWeight: '600',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  roleBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  roleText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  verificationBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  verificationText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  editButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  editButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 16,
    color: colors.text.primary,
    paddingVertical: spacing.sm,
  },
  fieldInput: {
    fontSize: 16,
    color: colors.text.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
  },
  logoutButton: {
    backgroundColor: colors.error,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  logoutButtonDisabled: {
    backgroundColor: colors.gray[400],
  },
  logoutButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  manageButton: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  manageButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  noSubscriptionContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  noSubscriptionText: {
    fontSize: 16,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  subscribeNowButton: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
  },
  subscribeNowButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierBadge: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
  },
  viewStatusText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  verifyNowButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  verifyNowText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
});