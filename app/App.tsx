import { StatusBar } from 'expo-status-bar';
import AppNavigator from './navigation/AppNavigator';
import { UserProvider } from './context/UserContext';
import { FeatureFlagService } from '@shared/services/FeatureFlagService';
import { ObservabilityService } from '@shared/services/ObservabilityService';
import { BetaUserService } from '@shared/services/BetaUserService';

// Initialize feature flags for MVP launch
FeatureFlagService.initialize('prod');

// Initialize observability system
ObservabilityService.initialize();

// Initialize beta user service
BetaUserService.initialize();

export default function App() {
  return (
    <UserProvider>
      <AppNavigator />
      <StatusBar style="auto" />
    </UserProvider>
  );
}