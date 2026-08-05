import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, TextInput } from 'react-native';
import { BetaUserService, BetaUser, BetaMetrics } from '../../services/BetaUserService';
import { useUser } from '../../context/UserContext';
import { AdminSecurityService } from '../../services/AdminSecurityService';

export const AdminBetaManagementScreen: React.FC = () => {
  const { user } = useUser();
  const [betaUsers, setBetaUsers] = useState<BetaUser[]>([]);
  const [metrics, setMetrics] = useState<BetaMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [selectedCohort, setSelectedCohort] = useState<'alpha' | 'beta' | 'early_access'>('beta');

  useEffect(() => {
    loadBetaData();
  }, []);

  const loadBetaData = () => {
    try {
      const users = BetaUserService.getAllBetaUsers();
      const betaMetrics = BetaUserService.getBetaMetrics();
      
      setBetaUsers(users);
      setMetrics(betaMetrics);
    } catch (error) {
      console.error('Failed to load beta data:', error);
    } finally {
      setLoading(false);
    }
  };

  const inviteBetaUser = async () => {
    if (!inviteEmail.trim() || !invitePhone.trim()) {
      Alert.alert('Error', 'Please enter email and phone number');
      return;
    }

    if (user?.role !== 'SUPER_ADMIN' && user?.role !== 'SENIOR_ADMIN') {
      Alert.alert('Error', 'Insufficient permissions');
      return;
    }

    try {
      const userId = `user_${Date.now()}`;
      const result = await BetaUserService.inviteBetaUser(
        userId,
        inviteEmail.trim(),
        invitePhone.trim(),
        'Buyer', // Default role
        selectedCohort,
        user.id
      );

      if (result.success) {
        Alert.alert('Success', 'Beta user invited successfully');
        setInviteEmail('');
        setInvitePhone('');
        loadBetaData();
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to invite beta user');
    }
  };

  const deactivateBetaUser = async (userId: string, userName: string) => {
    Alert.prompt(
      'Deactivate Beta User',
      `Enter reason for deactivating ${userName}:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          onPress: async (reason) => {
            if (!reason?.trim()) return;
            
            const result = await BetaUserService.deactivateBetaUser(userId, reason);
            if (result.success) {
              Alert.alert('Success', 'Beta user deactivated');
              loadBetaData();
            } else {
              Alert.alert('Error', result.error);
            }
          }
        }
      ]
    );
  };

  const renderMetricsCard = () => {
    if (!metrics) return null;

    const capacity = BetaUserService.getCapacityInfo();

    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Beta Program Metrics</Text>
        
        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{metrics.activeUsers}</Text>
            <Text style={styles.metricLabel}>Active Users</Text>
          </View>
          
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{capacity.alpha.current}/{capacity.alpha.max}</Text>
            <Text style={styles.metricLabel}>Alpha Users</Text>
          </View>
          
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{capacity.beta.current}/{capacity.beta.max}</Text>
            <Text style={styles.metricLabel}>Beta Users</Text>
          </View>
          
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{capacity.alpha.available + capacity.beta.available}</Text>
            <Text style={styles.metricLabel}>Available Slots</Text>
          </View>
        </View>

        <View style={styles.cohortDistribution}>
          <Text style={styles.distributionTitle}>User Distribution</Text>
          {Object.entries(metrics.usersByRole).map(([role, count]) => (
            <View key={role} style={styles.distributionRow}>
              <Text style={styles.distributionLabel}>{role}:</Text>
              <Text style={styles.distributionValue}>{count}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderInviteCard = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Invite Beta User</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email</Text>
        <TextInput
          style={styles.input}
          value={inviteEmail}
          onChangeText={setInviteEmail}
          placeholder="user@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone</Text>
        <TextInput
          style={styles.input}
          value={invitePhone}
          onChangeText={setInvitePhone}
          placeholder="+2348012345678"
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Cohort</Text>
        <View style={styles.cohortSelector}>
          {(['alpha', 'beta', 'early_access'] as const).map(cohort => (
            <TouchableOpacity
              key={cohort}
              style={[
                styles.cohortButton,
                selectedCohort === cohort && styles.cohortButtonSelected
              ]}
              onPress={() => setSelectedCohort(cohort)}
            >
              <Text style={[
                styles.cohortButtonText,
                selectedCohort === cohort && styles.cohortButtonTextSelected
              ]}>
                {cohort.replace('_', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.inviteButton} onPress={inviteBetaUser}>
        <Text style={styles.inviteButtonText}>Invite Beta User</Text>
      </TouchableOpacity>
    </View>
  );

  const renderBetaUsersList = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Beta Users ({betaUsers.length})</Text>
      
      {betaUsers.map(betaUser => (
        <View key={betaUser.id} style={styles.userCard}>
          <View style={styles.userHeader}>
            <View style={styles.userInfo}>
              <Text style={styles.userEmail}>{betaUser.email}</Text>
              <Text style={styles.userPhone}>{betaUser.phone}</Text>
              <Text style={styles.userRole}>{betaUser.role}</Text>
            </View>
            
            <View style={styles.userStatus}>
              <Text style={[
                styles.cohortBadge,
                { backgroundColor: betaUser.cohort === 'alpha' ? '#dc3545' : '#007bff' }
              ]}>
                {betaUser.cohort.toUpperCase()}
              </Text>
              <Text style={[
                styles.statusBadge,
                betaUser.isActive ? styles.activeBadge : styles.inactiveBadge
              ]}>
                {betaUser.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          <View style={styles.userDetails}>
            <Text style={styles.userDetail}>
              Invited: {betaUser.invitedAt.toLocaleDateString()}
            </Text>
            {betaUser.activatedAt && (
              <Text style={styles.userDetail}>
                Activated: {betaUser.activatedAt.toLocaleDateString()}
              </Text>
            )}
            <Text style={styles.userDetail}>
              Invited by: {betaUser.invitedBy}
            </Text>
          </View>

          {betaUser.isActive && (
            <TouchableOpacity
              style={styles.deactivateButton}
              onPress={() => deactivateBetaUser(betaUser.userId, betaUser.email)}
            >
              <Text style={styles.deactivateButtonText}>Deactivate</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading beta management...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Beta Program Management</Text>
        <Text style={styles.subtitle}>Manage beta users and program metrics</Text>
      </View>

      {renderMetricsCard()}
      {renderInviteCard()}
      {renderBetaUsersList()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#28a745',
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metric: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  metricLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  cohortDistribution: {
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    paddingTop: 12,
  },
  distributionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  distributionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  distributionLabel: {
    fontSize: 12,
    color: '#666',
  },
  distributionValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
  },
  cohortSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  cohortButton: {
    flex: 1,
    padding: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    alignItems: 'center',
  },
  cohortButtonSelected: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  cohortButtonText: {
    fontSize: 12,
    color: '#666',
  },
  cohortButtonTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
  inviteButton: {
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  inviteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  userCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  userInfo: {
    flex: 1,
  },
  userEmail: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  userPhone: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  userRole: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  userStatus: {
    alignItems: 'flex-end',
  },
  cohortBadge: {
    color: '#fff',
    fontSize: 8,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
    overflow: 'hidden',
  },
  statusBadge: {
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  activeBadge: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  inactiveBadge: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  userDetails: {
    marginBottom: 8,
  },
  userDetail: {
    fontSize: 10,
    color: '#666',
    marginBottom: 2,
  },
  deactivateButton: {
    backgroundColor: '#dc3545',
    padding: 6,
    borderRadius: 4,
    alignItems: 'center',
  },
  deactivateButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
});