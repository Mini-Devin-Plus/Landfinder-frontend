import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { UserProvider } from './src/context/UserContext';
import { FeatureFlagService } from './src/services/FeatureFlagService';
import { ObservabilityService } from './src/services/ObservabilityService';
import { BetaUserService } from './src/services/BetaUserService';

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
