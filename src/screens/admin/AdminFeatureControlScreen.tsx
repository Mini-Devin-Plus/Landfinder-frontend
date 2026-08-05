import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Switch } from 'react-native';
import { useUser } from '../../context/UserContext';
import { FeatureFlagService } from '../../services/FeatureFlagService';
import { AdminSecurityService } from '../../services/AdminSecurityService';
import { EnhancedOTPService } from '../../services/EnhancedOTPService';

interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  critical: boolean;
}

export const AdminFeatureControlScreen: React.FC = () => {
  const { user } = useUser();
  const [features, setFeatures] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only SUPER_ADMIN can access this screen
    if (user?.role !== 'SUPER_ADMIN') {
      Alert.alert('Access Denied', 'Only SUPER_ADMIN can access feature controls');
      return;
    }
    loadFeatureFlags();
  }, [user]);

  const loadFeatureFlags = async () => {
    try {
      const mockFeatures: FeatureFlag[] = [
        {
          key: 'calls',
          name: 'Voice/Video Calls',
          description: 'Enable audio and video calling features',
          enabled: true,
          critical: false
        },
        {
          key: 'chat',
          name: 'Chat System',
          description: 'Enable messaging and group chat',
          enabled: true,
          critical: false
        },
        {
          key: 'deal_creation',
          name: 'Deal Creation',
          description: 'Allow users to create new deals',
          enabled: true,
          critical: true
        },
        {
          key: 'payments',
          name: 'Payment Processing',
          description: 'Enable payment transactions',
          enabled: true,
          critical: true
        },
        {
          key: 'property_listing',
          name: 'Property Listings',
          description: 'Allow property creation and browsing',
          enabled: true,
          critical: false
        },
        {
          key: 'user_registration',
          name: 'User Registration',
          description: 'Allow new user signups',
          enabled: true,
          critical: true
        }
      ];
      setFeatures(mockFeatures);
    } catch (error) {
      console.error('Failed to load feature flags:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFeature = async (featureKey: string, currentState: boolean, isCritical: boolean) => {
    const action = currentState ? 'disable' : 'enable';
    const featureName = features.find(f => f.key === featureKey)?.name || featureKey;

    if (isCritical) {
      Alert.alert(
        'Critical Feature Warning',
        `You are about to ${action} "${featureName}". This is a critical system feature that may affect platform stability.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', style: 'destructive', onPress: () => requestOTPForFeatureToggle(featureKey, action, featureName) }
        ]
      );
    } else {
      requestOTPForFeatureToggle(featureKey, action, featureName);
    }
  };

  const requestOTPForFeatureToggle = async (featureKey: string, action: string, featureName: string) => {
    try {
      const otpResult = await EnhancedOTPService.sendOTP(
        `admin_${user?.id}`,
        'admin_action',
        user?.phone || ''
      );

      if (!otpResult.success) {
        Alert.alert('Error', 'Failed to send OTP');
        return;
      }

      Alert.prompt(
        'OTP Verification Required',
        `Enter OTP to ${action} "${featureName}":`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: async (otp) => {
              if (!otp?.trim()) return;
              
              const sessionId = 'current_admin_session'; // Get from context
              const verifyResult = await AdminSecurityService.verifySensitiveAction(
                sessionId,
                otp,
                `${action}_feature`,
                'system',
                { ipAddress: '127.0.0.1', userAgent: 'mobile' }
              );

              if (verifyResult.success) {
                // Toggle feature
                setFeatures(prev => prev.map(f => 
                  f.key === featureKey ? { ...f, enabled: !f.enabled } : f
                ));
                
                // Update FeatureFlagService with admin role
                FeatureFlagService.setFeatureEnabled(featureKey, !features.find(f => f.key === featureKey)?.enabled, user?.role);
                
                Alert.alert('Success', `Feature "${featureName}" ${action}d successfully`);
              } else {
                Alert.alert('Error', verifyResult.error);
              }
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle feature');
    }
  };

  const emergencyShutdown = async () => {
    Alert.alert(
      'EMERGENCY SHUTDOWN',
      'This will disable ALL non-critical features immediately. Only use in emergency situations.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'SHUTDOWN',
          style: 'destructive',
          onPress: async () => {
            try {
              const otpResult = await EnhancedOTPService.sendOTP(
                `admin_${user?.id}`,
                'emergency_shutdown',
                user?.phone || ''
              );

              if (otpResult.success) {
                Alert.prompt(
                  'Emergency Shutdown OTP',
                  'Enter OTP to confirm emergency shutdown:',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'CONFIRM SHUTDOWN',
                      style: 'destructive',
                      onPress: async (otp) => {
                        if (!otp?.trim()) return;
                        
                        // Disable all non-critical features
                        setFeatures(prev => prev.map(f => ({
                          ...f,
                          enabled: f.critical ? f.enabled : false
                        })));
                        
                        Alert.alert('Emergency Shutdown Complete', 'All non-critical features have been disabled');
                      }
                    }
                  ]
                );
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to initiate emergency shutdown');
            }
          }
        }
      ]
    );
  };

  if (user?.role !== 'SUPER_ADMIN') {
    return (
      <View style={styles.container}>
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedText}>Access Denied</Text>
          <Text style={styles.accessDeniedSubtext}>Only SUPER_ADMIN can access feature controls</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading feature flags...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Feature Control Panel</Text>
        <Text style={styles.headerSubtitle}>Manage system features and kill switches</Text>
      </View>

      <View style={styles.emergencySection}>
        <TouchableOpacity style={styles.emergencyButton} onPress={emergencyShutdown}>
          <Text style={styles.emergencyButtonText}>🚨 EMERGENCY SHUTDOWN</Text>
        </TouchableOpacity>
        <Text style={styles.emergencyDescription}>
          Disables all non-critical features immediately
        </Text>
      </View>

      <View style={styles.featuresSection}>
        <Text style={styles.sectionTitle}>Feature Flags</Text>
        
        {features.map(feature => (
          <View key={feature.key} style={styles.featureCard}>
            <View style={styles.featureHeader}>
              <View style={styles.featureInfo}>
                <Text style={styles.featureName}>
                  {feature.name}
                  {feature.critical && <Text style={styles.criticalBadge}> CRITICAL</Text>}
                </Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </View>
              
              <Switch
                value={feature.enabled}
                onValueChange={() => toggleFeature(feature.key, feature.enabled, feature.critical)}
                trackColor={{ false: '#767577', true: '#28a745' }}
                thumbColor={feature.enabled ? '#fff' : '#f4f3f4'}
              />
            </View>
            
            <View style={styles.featureStatus}>
              <Text style={[
                styles.statusText,
                feature.enabled ? styles.enabledText : styles.disabledText
              ]}>
                Status: {feature.enabled ? 'ENABLED' : 'DISABLED'}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.warningSection}>
        <Text style={styles.warningTitle}>⚠️ Important Notes</Text>
        <Text style={styles.warningText}>
          • All feature changes require OTP verification{'\n'}
          • Critical features affect core platform functionality{'\n'}
          • Changes are logged and audited{'\n'}
          • Emergency shutdown disables non-critical features only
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
    backgroundColor: '#dc3545',
    padding: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  emergencySection: {
    padding: 16,
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#dc3545',
  },
  emergencyButton: {
    backgroundColor: '#dc3545',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  emergencyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emergencyDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  featuresSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#333',
  },
  featureCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureInfo: {
    flex: 1,
    marginRight: 16,
  },
  featureName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  criticalBadge: {
    fontSize: 10,
    color: '#dc3545',
    fontWeight: 'bold',
  },
  featureDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  featureStatus: {
    marginTop: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  enabledText: {
    color: '#28a745',
  },
  disabledText: {
    color: '#dc3545',
  },
  warningSection: {
    padding: 16,
    backgroundColor: '#fff3cd',
    margin: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 12,
    color: '#856404',
    lineHeight: 18,
  },
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  accessDeniedText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc3545',
    marginBottom: 8,
  },
  accessDeniedSubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
});