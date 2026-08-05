import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, Text, StyleSheet } from 'react-native';
import AuthNavigator from './AuthNavigator';
import AppTabs from './AppTabs';
import { AdminNavigator } from './AdminNavigator';
import { useUser } from '../context/UserContext';
import { BetaUserService } from '../services/BetaUserService';
import { colors } from '../theme/colors';

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

export default function AppNavigator() {
  const { user, loading } = useUser();

  if (loading) return <LoadingScreen />;

  // Check if user is admin
  const isAdmin = user && ['ADMIN', 'SENIOR_ADMIN', 'SUPER_ADMIN'].includes(user.role);
  
  // Check if user is in beta program (for non-admin users)
  const isBetaUser = user && !isAdmin ? BetaUserService.isBetaUser(user.id) : true;

  return (
    <NavigationContainer>
      {!user ? (
        <AuthNavigator />
      ) : isAdmin ? (
        <AdminNavigator />
      ) : isBetaUser ? (
        <AppTabs />
      ) : (
        <BetaAccessDeniedScreen />
      )}
    </NavigationContainer>
  );
}

function BetaAccessDeniedScreen() {
  return (
    <View style={styles.betaAccessDenied}>
      <Text style={styles.betaTitle}>VerifyHome Beta</Text>
      <Text style={styles.betaMessage}>
        VerifyHome is currently in beta testing.
        Access is limited to invited users only.
      </Text>
      <Text style={styles.betaSubtext}>
        Thank you for your interest in VerifyHome!
        We'll be launching publicly soon.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
  betaAccessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 32,
  },
  betaTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 16,
  },
  betaMessage: {
    fontSize: 18,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
  },
  betaSubtext: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});