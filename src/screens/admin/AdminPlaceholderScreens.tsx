import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const AdminDealManagementScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Deal Management</Text>
      <Text style={styles.subtitle}>Monitor deals, resolve disputes</Text>
    </View>
  );
};

export const AdminCallChatManagementScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Call & Chat Management</Text>
      <Text style={styles.subtitle}>Monitor communications</Text>
    </View>
  );
};

export const AdminPaymentMonitorScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Payment Monitor</Text>
      <Text style={styles.subtitle}>Transaction monitoring</Text>
    </View>
  );
};

export const AdminSecurityFraudScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Security & Fraud</Text>
      <Text style={styles.subtitle}>Fraud detection, security monitoring</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});