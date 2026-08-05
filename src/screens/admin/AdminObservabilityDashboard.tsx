import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { AuthMetricsService, DealMetricsService, CallMetricsService, PaymentMetricsService, FraudMetricsService } from '../../services/MetricsServices';
import { EarlyWarningService } from '../../services/EarlyWarningService';
import { EventLogger } from '../../services/EventLogger';

interface SystemHealth {
  score: number;
  status: 'healthy' | 'warning' | 'critical';
  activeWarnings: number;
  criticalWarnings: number;
}

export const AdminObservabilityDashboard: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    score: 100,
    status: 'healthy',
    activeWarnings: 0,
    criticalWarnings: 0
  });
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    loadObservabilityData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadObservabilityData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadObservabilityData = async () => {
    try {
      // Check early warning system
      EarlyWarningService.checkAllThresholds();
      
      // Get system health
      const health = EarlyWarningService.getSystemHealthScore();
      setSystemHealth(health);
      
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load observability data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadObservabilityData();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return '#28a745';
      case 'warning': return '#ffc107';
      case 'critical': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const renderSystemHealthCard = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>System Health</Text>
      <View style={styles.healthContainer}>
        <View style={styles.healthScore}>
          <Text style={[styles.scoreText, { color: getStatusColor(systemHealth.status) }]}>
            {systemHealth.score}
          </Text>
          <Text style={styles.scoreLabel}>Health Score</Text>
        </View>
        <View style={styles.healthDetails}>
          <Text style={[styles.statusText, { color: getStatusColor(systemHealth.status) }]}>
            {systemHealth.status.toUpperCase()}
          </Text>
          <Text style={styles.warningText}>
            {systemHealth.activeWarnings} active warnings
          </Text>
          {systemHealth.criticalWarnings > 0 && (
            <Text style={[styles.warningText, { color: '#dc3545' }]}>
              {systemHealth.criticalWarnings} critical
            </Text>
          )}
        </View>
      </View>
    </View>
  );

  const renderAuthMetricsCard = () => {
    const otpMetrics = AuthMetricsService.getOTPMetrics('day');
    const loginMetrics = AuthMetricsService.getLoginAttempts('day');
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Authentication (24h)</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{otpMetrics.total}</Text>
            <Text style={styles.metricLabel}>OTPs Sent</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: otpMetrics.successRate > 80 ? '#28a745' : '#dc3545' }]}>
              {otpMetrics.successRate.toFixed(1)}%
            </Text>
            <Text style={styles.metricLabel}>OTP Success</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{loginMetrics.total}</Text>
            <Text style={styles.metricLabel}>Login Attempts</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: loginMetrics.successRate > 80 ? '#28a745' : '#dc3545' }]}>
              {loginMetrics.successRate.toFixed(1)}%
            </Text>
            <Text style={styles.metricLabel}>Login Success</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderCallMetricsCard = () => {
    const callMetrics = CallMetricsService.getCallMetrics('day');
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Calls & Communication (24h)</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{callMetrics.totalCalls}</Text>
            <Text style={styles.metricLabel}>Total Calls</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: callMetrics.dropRate < 10 ? '#28a745' : '#dc3545' }]}>
              {callMetrics.dropRate.toFixed(1)}%
            </Text>
            <Text style={styles.metricLabel}>Drop Rate</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{Math.round(callMetrics.averageDuration / 60)}m</Text>
            <Text style={styles.metricLabel}>Avg Duration</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: callMetrics.flaggedCalls > 5 ? '#dc3545' : '#28a745' }]}>
              {callMetrics.flaggedCalls}
            </Text>
            <Text style={styles.metricLabel}>Flagged</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderPaymentMetricsCard = () => {
    const paymentMetrics = PaymentMetricsService.getPaymentMetrics('day');
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Payments (24h)</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{paymentMetrics.totalTransactions}</Text>
            <Text style={styles.metricLabel}>Transactions</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: paymentMetrics.successRate > 90 ? '#28a745' : '#dc3545' }]}>
              {paymentMetrics.successRate.toFixed(1)}%
            </Text>
            <Text style={styles.metricLabel}>Success Rate</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: paymentMetrics.providerHealth.flutterwave > 90 ? '#28a745' : '#dc3545' }]}>
              {paymentMetrics.providerHealth.flutterwave.toFixed(0)}%
            </Text>
            <Text style={styles.metricLabel}>Flutterwave</Text>
          </View>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: paymentMetrics.providerHealth.paystack > 90 ? '#28a745' : '#dc3545' }]}>
              {paymentMetrics.providerHealth.paystack.toFixed(0)}%
            </Text>
            <Text style={styles.metricLabel}>Paystack</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderFraudMetricsCard = () => {
    const fraudMetrics = FraudMetricsService.getFraudMetrics();
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fraud & Risk</Text>
        <View style={styles.fraudGrid}>
          <View style={styles.riskDistribution}>
            <Text style={styles.riskTitle}>Risk Distribution</Text>
            <View style={styles.riskBars}>
              <View style={styles.riskBar}>
                <Text style={[styles.riskLabel, { color: '#28a745' }]}>Low: {fraudMetrics.riskDistribution.low}</Text>
                <View style={[styles.riskBarFill, { backgroundColor: '#28a745', width: `${Math.min(fraudMetrics.riskDistribution.low * 10, 100)}%` }]} />
              </View>
              <View style={styles.riskBar}>
                <Text style={[styles.riskLabel, { color: '#ffc107' }]}>Med: {fraudMetrics.riskDistribution.medium}</Text>
                <View style={[styles.riskBarFill, { backgroundColor: '#ffc107', width: `${Math.min(fraudMetrics.riskDistribution.medium * 10, 100)}%` }]} />
              </View>
              <View style={styles.riskBar}>
                <Text style={[styles.riskLabel, { color: '#dc3545' }]}>High: {fraudMetrics.riskDistribution.high}</Text>
                <View style={[styles.riskBarFill, { backgroundColor: '#dc3545', width: `${Math.min(fraudMetrics.riskDistribution.high * 10, 100)}%` }]} />
              </View>
            </View>
          </View>
          <View style={styles.fraudStats}>
            <View style={styles.metric}>
              <Text style={styles.metricValue}>{fraudMetrics.flaggedUsers}</Text>
              <Text style={styles.metricLabel}>Flagged Users</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricValue}>{fraudMetrics.suspiciousActivities}</Text>
              <Text style={styles.metricLabel}>Suspicious</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderActiveWarningsCard = () => {
    const activeWarnings = EarlyWarningService.getActiveWarnings();
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Active Warnings</Text>
        {activeWarnings.length === 0 ? (
          <Text style={styles.noWarningsText}>No active warnings</Text>
        ) : (
          activeWarnings.slice(0, 5).map((warning, index) => (
            <View key={index} style={styles.warningItem}>
              <View style={styles.warningHeader}>
                <Text style={[styles.warningName, { color: warning.threshold.severity === 'critical' ? '#dc3545' : '#ffc107' }]}>
                  {warning.threshold.name.replace(/_/g, ' ').toUpperCase()}
                </Text>
                <Text style={styles.warningValue}>
                  {warning.currentValue}{warning.threshold.unit === 'percentage' ? '%' : ''}
                </Text>
              </View>
              <Text style={styles.warningDescription}>{warning.threshold.description}</Text>
            </View>
          ))
        )}
      </View>
    );
  };

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>System Observability</Text>
        <Text style={styles.subtitle}>
          Last updated: {lastUpdated.toLocaleTimeString()}
        </Text>
      </View>

      {renderSystemHealthCard()}
      {renderActiveWarningsCard()}
      {renderAuthMetricsCard()}
      {renderCallMetricsCard()}
      {renderPaymentMetricsCard()}
      {renderFraudMetricsCard()}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          📊 Read-only observability dashboard
        </Text>
        <Text style={styles.footerText}>
          Memory: {EventLogger.getMemoryUsage().memoryEstimate}
        </Text>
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
    backgroundColor: '#007bff',
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 12,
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
  healthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  healthScore: {
    alignItems: 'center',
    marginRight: 20,
  },
  scoreText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
  },
  healthDetails: {
    flex: 1,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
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
  fraudGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  riskDistribution: {
    flex: 2,
  },
  riskTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  riskBars: {
    gap: 4,
  },
  riskBar: {
    marginBottom: 4,
  },
  riskLabel: {
    fontSize: 10,
    marginBottom: 2,
  },
  riskBarFill: {
    height: 4,
    borderRadius: 2,
  },
  fraudStats: {
    flex: 1,
    gap: 8,
  },
  noWarningsText: {
    textAlign: 'center',
    color: '#28a745',
    fontStyle: 'italic',
    padding: 20,
  },
  warningItem: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#fff3cd',
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#ffc107',
  },
  warningHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  warningName: {
    fontSize: 12,
    fontWeight: '600',
  },
  warningValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  warningDescription: {
    fontSize: 10,
    color: '#666',
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10,
    color: '#666',
    marginBottom: 2,
  },
});