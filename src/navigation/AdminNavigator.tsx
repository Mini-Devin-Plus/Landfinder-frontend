import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminUserManagementScreen } from '../screens/admin/AdminUserManagementScreen';
import { AdminFeatureControlScreen } from '../screens/admin/AdminFeatureControlScreen';
import { AdminObservabilityDashboard } from '../screens/admin/AdminObservabilityDashboard';
import { 
  AdminDealManagementScreen,
  AdminCallChatManagementScreen,
  AdminPaymentMonitorScreen,
  AdminSecurityFraudScreen
} from '../screens/admin/AdminPlaceholderScreens';

const Stack = createStackNavigator();

export const AdminNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="AdminDashboard"
      screenOptions={{
        headerStyle: { backgroundColor: '#dc3545' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' }
      }}
    >
      <Stack.Screen 
        name="AdminDashboard" 
        component={AdminDashboardScreen}
        options={{ title: 'Admin Portal' }}
      />
      <Stack.Screen 
        name="AdminObservability" 
        component={AdminObservabilityDashboard}
        options={{ title: 'System Observability' }}
      />
      <Stack.Screen 
        name="AdminBetaManagement" 
        component={AdminBetaManagementScreen}
        options={{ title: 'Beta Management' }}
      />
      <Stack.Screen 
        name="AdminUserManagement" 
        component={AdminUserManagementScreen}
        options={{ title: 'User Management' }}
      />
      <Stack.Screen 
        name="AdminDealManagement" 
        component={AdminDealManagementScreen}
        options={{ title: 'Deal Management' }}
      />
      <Stack.Screen 
        name="AdminCallChatManagement" 
        component={AdminCallChatManagementScreen}
        options={{ title: 'Call & Chat Management' }}
      />
      <Stack.Screen 
        name="AdminPaymentMonitor" 
        component={AdminPaymentMonitorScreen}
        options={{ title: 'Payment Monitor' }}
      />
      <Stack.Screen 
        name="AdminSecurityFraud" 
        component={AdminSecurityFraudScreen}
        options={{ title: 'Security & Fraud' }}
      />
      <Stack.Screen 
        name="AdminFeatureControl" 
        component={AdminFeatureControlScreen}
        options={{ title: 'Feature Control' }}
      />
    </Stack.Navigator>
  );
};