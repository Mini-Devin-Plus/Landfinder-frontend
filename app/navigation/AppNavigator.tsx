import React from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { View, Text, StyleSheet } from 'react-native';
import AuthNavigator from './AuthNavigator';
import AppTabs from './AppTabs';
import { useUser } from '../context/UserContext';
import { BetaUserService } from '@shared/services/BetaUserService';
import { colors } from '../theme/colors';

const linking: LinkingOptions<any> = {
  prefixes: ['landfinder://'],
  config: {
    screens: {
      Home: {
        screens: {
          DealStatus: {
            path: 'deal-status',
            parse: {
              dealId: (dealId: string) => dealId,
              payment: (payment: string) => payment,
            },
          },
        },
      },
    },
  },
};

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

  // Main app: No admin access - admins use separate admin-web portal
  // In dev mode, bypass beta gate so testing is not blocked
  const isBetaUser = user ? (__DEV__ || BetaUserService.isBetaUser(user.id)) : false;

  return (
    <NavigationContainer linking={linking}>
      {!user ? (
        <AuthNavigator />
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
      <Text style={styles.betaTitle}>Landfinder Beta</Text>
      <Text style={styles.betaMessage}>
        Landfinder is currently in beta testing.
        Access is limited to invited users only.
      </Text>
      <Text style={styles.betaSubtext}>
        Thank you for your interest in Landfinder!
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
