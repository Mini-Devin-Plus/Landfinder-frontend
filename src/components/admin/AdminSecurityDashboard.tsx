import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  ScrollView,
  RefreshControl
} from 'react-native';
import { AdminSecurityService } from '../../services/AdminSecurityService';
import { FraudDetectionService } from '../../services/FraudDetectionService';
import { PaymentSecurityService } from '../../services/PaymentSecurityService';
import { useUser } from '../../context/UserContext';

interface SecurityDashboardData {
  fraudAlerts: any[];
  paymentAnomalies: any[];
  adminSessions: any[];
  auditLogs: any[];
  fraudStats: any;
}

export const AdminSecurityDashboard: React.FC = () => {
  const { user } = useUser();
  const [dashboardData, setDashboardData] = useState<SecurityDashboardData>({
    fraudAlerts: [],
    paymentAnomalies: [],
    adminSessions: [],
    auditLogs: [],
    fraudStats: {}
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load security data
      const [fraudAlerts, paymentAnomalies, adminSessions, auditLogs, fraudStats] = await Promise.all([
        FraudDetectionService.getFraudAlerts('pending'),
        PaymentSecurityService.getAnomalyAlerts('high'),
        AdminSecurityService.getActiveSessions(),
        AdminSecurityService.getAuditLogs(50),
        FraudDetectionService.getFraudStatistics()
      ]);

      setDashboardData({
        fraudAlerts: fraudAlerts.slice(0, 10),
        paymentAnomalies: paymentAnomalies.slice(0, 10),
        adminSessions,
        auditLogs: auditLogs.slice(0, 20),
        fraudStats
      });
    } catch (error) {
      console.error('Failed to load security dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const handleResolveAlert = (alertId: string) => {
    Alert.alert(
      'Resolve Fraud Alert',
      'How would you like to resolve this alert?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'False Positive', 
          onPress: () => resolveAlert(alertId, 'false_positive')
        },
        { 
          text: 'Resolved', 
          onPress: () => resolveAlert(alertId, 'resolved')
        }
      ]
    );
  };

  const resolveAlert = (alertId: string, status: 'resolved' | 'false_positive') => {
    if (!user) return;
    
    const success = FraudDetectionService.resolveAlert(alertId, user.id, status);
    if (success) {
      Alert.alert('Success', 'Alert resolved successfully');
      loadDashboardData();
    } else {
      Alert.alert('Error', 'Failed to resolve alert');
    }
  };

  const renderFraudAlert = ({ item }: { item: any }) => (
    <View style={[styles.alertCard, getSeverityStyle(item.severity)]}>
      <View style={styles.alertHeader}>
        <Text style={styles.alertType}>{item.type.replace('_', ' ').toUpperCase()}</Text>
        <Text style={[styles.alertSeverity, { color: getSeverityColor(item.severity) }]}>
          {item.severity.toUpperCase()}
        </Text>
      </View>
      
      <Text style={styles.alertDescription}>{item.description}</Text>
      
      <View style={styles.alertMeta}>
        <Text style={styles.alertMetaText}>Risk Score: {item.riskScore}/100</Text>
        <Text style={styles.alertMetaText}>
          {item.createdAt.toLocaleString()}
        </Text>
      </View>
      
      <TouchableOpacity 
        style={styles.resolveButton}
        onPress={() => handleResolveAlert(item.id)}
      >
        <Text style={styles.resolveButtonText}>Resolve</Text>
      </TouchableOpacity>
    </View>
  );

  const renderPaymentAnomaly = ({ item }: { item: any }) => (
    <View style={styles.anomalyCard}>
      <View style={styles.anomalyHeader}>
        <Text style={styles.anomalyType}>{item.type.replace('_', ' ').toUpperCase()}</Text>
        <Text style={[styles.anomalySeverity, { color: getSeverityColor(item.severity) }]}>
          {item.severity.toUpperCase()}
        </Text>
      </View>
      
      <Text style={styles.anomalyDescription}>{item.description}</Text>
      
      <Text style={styles.anomalyTime}>
        {item.createdAt.toLocaleString()}
      </Text>
    </View>
  );

  const renderAuditLog = ({ item }: { item: any }) => (
    <View style={styles.auditCard}>
      <View style={styles.auditHeader}>
        <Text style={styles.auditAction}>{item.action}</Text>
        <Text style={styles.auditResource}>{item.resource}</Text>
      </View>
      
      <Text style={styles.auditUser}>
        User: {item.userId.replace(/(.{4}).*(.{4})/, '$1***$2')}
      </Text>
      
      <Text style={styles.auditTime}>
        {item.timestamp.toLocaleString()}
      </Text>
    </View>
  );

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'critical': return { borderLeftColor: '#dc3545', borderLeftWidth: 4 };
      case 'high': return { borderLeftColor: '#fd7e14', borderLeftWidth: 4 };
      case 'medium': return { borderLeftColor: '#ffc107', borderLeftWidth: 4 };
      default: return { borderLeftColor: '#28a745', borderLeftWidth: 4 };
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#dc3545';
      case 'high': return '#fd7e14';
      case 'medium': return '#ffc107';
      default: return '#28a745';
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading security dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <Text style={styles.title}>Security Dashboard</Text>
      
      {/* Security Statistics */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardData.fraudStats.totalAlerts || 0}</Text>
          <Text style={styles.statLabel}>Fraud Alerts</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardData.paymentAnomalies.length}</Text>
          <Text style={styles.statLabel}>Payment Anomalies</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dashboardData.adminSessions.length}</Text>
          <Text style={styles.statLabel}>Active Sessions</Text>
        </View>
      </View>

      {/* Fraud Alerts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Pending Fraud Alerts ({dashboardData.fraudAlerts.length})
        </Text>
        {dashboardData.fraudAlerts.length === 0 ? (
          <Text style={styles.emptyText}>No pending fraud alerts</Text>
        ) : (
          <FlatList
            data={dashboardData.fraudAlerts}
            renderItem={renderFraudAlert}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        )}
      </View>

      {/* Payment Anomalies */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Payment Anomalies ({dashboardData.paymentAnomalies.length})
        </Text>
        {dashboardData.paymentAnomalies.length === 0 ? (
          <Text style={styles.emptyText}>No payment anomalies detected</Text>
        ) : (
          <FlatList
            data={dashboardData.paymentAnomalies}
            renderItem={renderPaymentAnomaly}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        )}
      </View>

      {/* Recent Admin Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Recent Admin Activity ({dashboardData.auditLogs.length})
        </Text>
        <FlatList
          data={dashboardData.auditLogs}
          renderItem={renderAuditLog}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 16,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc3545',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    padding: 20,
  },
  alertCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  alertSeverity: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  alertDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  alertMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  alertMetaText: {
    fontSize: 12,
    color: '#888',
  },
  resolveButton: {
    backgroundColor: '#007bff',
    padding: 8,
    borderRadius: 4,
    alignSelf: 'flex-end',
  },
  resolveButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  anomalyCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
  },
  anomalyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  anomalyType: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  anomalySeverity: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  anomalyDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  anomalyTime: {
    fontSize: 11,
    color: '#888',
  },
  auditCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    elevation: 1,
  },
  auditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  auditAction: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007bff',
  },
  auditResource: {
    fontSize: 12,
    color: '#666',
  },
  auditUser: {
    fontSize: 11,
    color: '#888',
    marginBottom: 2,
  },
  auditTime: {
    fontSize: 10,
    color: '#aaa',
  },
});