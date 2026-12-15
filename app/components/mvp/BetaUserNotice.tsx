import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BetaUserService } from '../../shared/services/BetaUserService';
import { useUser } from '../../context/UserContext';

export const BetaUserNotice: React.FC = () => {
  const { user } = useUser();

  if (!user || !BetaUserService.isBetaUser(user.id)) {
    return null;
  }

  const betaUser = BetaUserService.getBetaUser(user.id);
  if (!betaUser) return null;

  const getCohortColor = (cohort: string) => {
    switch (cohort) {
      case 'alpha': return '#dc3545';
      case 'beta': return '#007bff';
      case 'early_access': return '#28a745';
      default: return '#6c757d';
    }
  };

  const getCohortLabel = (cohort: string) => {
    switch (cohort) {
      case 'alpha': return 'Alpha Tester';
      case 'beta': return 'Beta User';
      case 'early_access': return 'Early Access';
      default: return 'Beta Program';
    }
  };

  return (
    <View style={[styles.container, { borderLeftColor: getCohortColor(betaUser.cohort) }]}>
      <View style={styles.header}>
        <Text style={[styles.badge, { backgroundColor: getCohortColor(betaUser.cohort) }]}>
          {getCohortLabel(betaUser.cohort)}
        </Text>
        <Text style={styles.title}>You're in the Landfinder Beta Program!</Text>
      </View>
      <Text style={styles.description}>
        Help us improve by testing new features and providing feedback. 
        Your experience helps shape the future of Landfinder.
      </Text>
      <Text style={styles.note}>
        🔒 All your data is secure and your privacy is protected
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    margin: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    overflow: 'hidden',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  description: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
    marginBottom: 6,
  },
  note: {
    fontSize: 10,
    color: '#888',
    fontStyle: 'italic',
  },
});