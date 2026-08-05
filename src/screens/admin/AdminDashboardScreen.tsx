import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useUser } from '../../context/UserContext';

interface SystemStats {
  activeUsers: number;
  activeDeals: { escrow: number; standard: number };
  liveCalls: number;
  fraudAlerts: number;
  paymentStatus: { flutterwave: boolean; paystack: boolean };
}

export const AdminDashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useUser();
  const [stats, setStats] = useState<SystemStats>({
    activeUsers: 0,
    activeDeals: { escrow: 0, standard: 0 },
    liveCalls: 0,
    fraudAlerts: 0,
    paymentStatus: { flutterwave: true, paystack: true }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSystemStats();
  }, []);

  const loadSystemStats = async () => {
    try {
      setStats({
        activeUsers: 1247,
        activeDeals: { escrow: 23, standard: 8 },
        liveCalls: 5,
        fraudAlerts: 2,
        paymentStatus: { flutterwave: true, paystack: true }
      });
    } catch (error) {
      console.error('Failed to load system stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const adminMenuItems = [
    { 
      title: 'System Observability', 
      screen: 'AdminObservability', 
      icon: '📊', 
      description: 'System metrics and monitoring',
      minRole: 'ADMIN'
    },
    { 
      title: 'Beta Management', 
      screen: 'AdminBetaManagement', 
      icon: '🧪', 
      description: 'Manage beta users and program',
      minRole: 'SENIOR_ADMIN'
    },
    { 
      title: 'User Management', 
      screen: 'AdminUserManagement', 
      icon: '👥', 
      description: 'Manage users, suspensions',
      minRole: 'ADMIN'
    },
    { 
      title: 'Deal Management', 
      screen: 'AdminDealManagement', 
      icon: '📋', 
      description: 'Monitor deals, resolve disputes',
      minRole: 'ADMIN'
    },
    { 
      title: 'Call & Chat', 
      screen: 'AdminCallChatManagement', 
      icon: '📞', 
      description: 'Monitor communications',
      minRole: 'ADMIN'
    },
    { 
      title: 'Payment Monitor', 
      screen: 'AdminPaymentMonitor', 
      icon: '💳', 
      description: 'Transaction monitoring',
      minRole: 'SENIOR_ADMIN'
    },
    { 
      title: 'Security & Fraud', 
      screen: 'AdminSecurityFraud', 
      icon: '🛡️', 
      description: 'Fraud detection, security',
      minRole: 'SENIOR_ADMIN'
    },
    { 
      title: 'Feature Control', 
      screen: 'AdminFeatureControl', 
      icon: '⚙️', 
      description: 'Feature flags, kill switches',
      minRole: 'SUPER_ADMIN'
    }
  ];

  const hasPermission = (minRole: string): boolean => {
    const roleHierarchy = { 'ADMIN': 1, 'SENIOR_ADMIN': 2, 'SUPER_ADMIN': 3 };
    const userLevel = roleHierarchy[user?.role as keyof typeof roleHierarchy] || 0;
    const requiredLevel = roleHierarchy[minRole as keyof typeof roleHierarchy] || 999;
    return userLevel >= requiredLevel;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading admin dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome, {user?.role}</Text>
        <Text style={styles.subtitle}>VerifyHome Admin Portal</Text>
      </View>

      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>System Overview</Text>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.activeUsers}</Text>
            <Text style={styles.statLabel}>Active Users</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.activeDeals.escrow + stats.activeDeals.standard}</Text>
            <Text style={styles.statLabel}>Active Deals</Text>
            <Text style={styles.statSubtext}>
              {stats.activeDeals.escrow} escrow, {stats.activeDeals.standard} standard
            </Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.liveCalls}</Text>
            <Text style={styles.statLabel}>Live Calls</Text>
          </View>
          
          <View style={[styles.statCard, stats.fraudAlerts > 0 && styles.alertCard]}>
            <Text style={[styles.statNumber, stats.fraudAlerts > 0 && styles.alertText]}>
              {stats.fraudAlerts}
            </Text>
            <Text style={styles.statLabel}>Fraud Alerts</Text>
          </View>
        </View>

        <View style={styles.paymentStatus}>
          <Text style={styles.statusTitle}>Payment Providers</Text>
          <View style={styles.statusRow}>
            <Text style={styles.providerText}>
              Flutterwave: {stats.paymentStatus.flutterwave ? '✅ Online' : '❌ Offline'}
            </Text>
            <Text style={styles.providerText}>
              Paystack: {stats.paymentStatus.paystack ? '✅ Online' : '❌ Offline'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.menuContainer}>
        <Text style={styles.sectionTitle}>Admin Functions</Text>
        
        {adminMenuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.menuItem,
              !hasPermission(item.minRole) && styles.menuItemDisabled
            ]}
            onPress={() => hasPermission(item.minRole) && navigation.navigate(item.screen)}
            disabled={!hasPermission(item.minRole)}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <View style={styles.menuContent}>
              <Text style={[
                styles.menuTitle,
                !hasPermission(item.minRole) && styles.menuTitleDisabled
              ]}>
                {item.title}
              </Text>
              <Text style={styles.menuDescription}>{item.description}</Text>
              {!hasPermission(item.minRole) && (
                <Text style={styles.permissionText}>Requires {item.minRole}</Text>
              )}
            </View>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#dc3545',
    padding: 20,
    paddingTop: 10,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  statsContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#333',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
  },
  alertCard: {
    backgroundColor: '#fff5f5',
    borderColor: '#dc3545',
    borderWidth: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  alertText: {
    color: '#dc3545',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statSubtext: {
    fontSize: 10,
    color: '#888',
    marginTop: 2,
  },
  paymentStatus: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  providerText: {
    fontSize: 12,
    color: '#666',
  },
  menuContainer: {
    padding: 16,
  },
  menuItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
  menuIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  menuTitleDisabled: {
    color: '#999',
  },
  menuDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  permissionText: {
    fontSize: 10,
    color: '#dc3545',
    marginTop: 2,
  },
  menuArrow: {
    fontSize: 18,
    color: '#666',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
});