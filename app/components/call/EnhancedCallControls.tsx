import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { CallEnhancementService } from '../../shared/services/MockServices';
// Mock RTCService
const RTCService = {
  enableScreenShare: () => Promise.resolve({ success: true }),
  disableScreenShare: () => Promise.resolve({ success: true }),
  startRecording: () => Promise.resolve({ success: true }),
  stopRecording: () => Promise.resolve({ success: true })
};
import { FeatureFlagService } from '../../shared/services/FeatureFlagService';

interface EnhancedCallControlsProps {
  callSessionId: string;
  userId: string;
  userRole: string;
  isInitiator: boolean;
  onFeatureUsed?: (feature: string) => void;
}

export const EnhancedCallControls: React.FC<EnhancedCallControlsProps> = ({
  callSessionId,
  userId,
  userRole,
  isInitiator,
  onFeatureUsed
}) => {
  const [presentationMode, setPresentationMode] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  
  const featureFlags = CallEnhancementService.getFeatureFlags();
  const rtcProvider = RTCService.getProvider();
  const canScreenShare = rtcProvider.canScreenShare?.() || false;
  
  // Override with centralized feature flags
  const mvpFlags = FeatureFlagService.getFlags();
  const screenSharingEnabled = mvpFlags.screenSharingEnabled && featureFlags.screenSharingEnabled;
  const presentationEnabled = mvpFlags.presentationModeEnabled && featureFlags.presentationModeEnabled;
  const recordingEnabled = mvpFlags.recordingMetadataEnabled && featureFlags.recordingMetadataEnabled;
  const enhancedModerationEnabled = mvpFlags.enhancedModerationEnabled && featureFlags.enhancedModerationEnabled;

  const handleScreenShare = async () => {
    if (!screenSharingEnabled || !canScreenShare) {
      Alert.alert('Coming Soon', 'Screen sharing will be available in a future update');
      return;
    }

    try {
      if (screenSharing) {
        await rtcProvider.stopScreenShare?.();
        setScreenSharing(false);
      } else {
        await rtcProvider.startScreenShare?.();
        setScreenSharing(true);
      }
      onFeatureUsed?.('screen_share');
    } catch (error) {
      Alert.alert('Error', 'Screen sharing not available');
    }
  };

  const handlePresentationMode = () => {
    if (!featureFlags.presentationModeEnabled) {
      Alert.alert('Coming Soon', 'Presentation mode will be available in a future update');
      return;
    }

    Alert.prompt(
      'Enable Presentation Mode',
      'Enter OTP to enable presentation mode:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Enable',
          onPress: async (otpCode) => {
            if (otpCode?.trim()) {
              const result = await CallEnhancementService.enablePresentationMode(
                callSessionId,
                userId,
                userRole,
                otpCode.trim()
              );
              if (result.success) {
                setPresentationMode(true);
                onFeatureUsed?.('presentation_mode');
                Alert.alert('Success', 'Presentation mode enabled');
              } else {
                Alert.alert('Error', result.error || 'Failed to enable presentation mode');
              }
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const handleRecordingRequest = () => {
    if (!featureFlags.recordingMetadataEnabled) {
      Alert.alert('Coming Soon', 'Call recording metadata will be available in a future update');
      return;
    }

    Alert.prompt(
      'Request Recording Metadata',
      'Enter reason and OTP:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request',
          onPress: async (input) => {
            const [reason, otpCode] = (input || '').split('|');
            if (reason?.trim() && otpCode?.trim()) {
              const result = await CallEnhancementService.requestRecordingMetadata(
                callSessionId,
                userId,
                reason.trim(),
                otpCode.trim()
              );
              if (result.success) {
                onFeatureUsed?.('recording_metadata');
                Alert.alert('Success', 'Recording metadata requested');
              } else {
                Alert.alert('Error', result.error || 'Failed to request recording');
              }
            }
          }
        }
      ],
      'plain-text',
      'Reason|OTP'
    );
  };

  const handleEnhancedFlag = () => {
    if (!featureFlags.enhancedModerationEnabled) {
      Alert.alert('Coming Soon', 'Enhanced moderation will be available in a future update');
      return;
    }

    Alert.alert(
      'Report Issue',
      'Select issue category:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Harassment', onPress: () => createFlag('harassment', 'medium') },
        { text: 'Fraud Attempt', onPress: () => createFlag('fraud_attempt', 'high') },
        { text: 'Off-Platform Pressure', onPress: () => createFlag('off_platform_pressure', 'medium') },
        { text: 'Impersonation', onPress: () => createFlag('impersonation', 'high') },
        { text: 'Other', onPress: () => createFlag('other', 'low') }
      ]
    );
  };

  const createFlag = async (category: any, severity: any) => {
    Alert.prompt(
      'Describe Issue',
      'Please provide details:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async (description) => {
            if (description?.trim()) {
              await CallEnhancementService.createEnhancedModerationFlag(
                callSessionId,
                userId,
                category,
                severity,
                description.trim()
              );
              onFeatureUsed?.('enhanced_moderation');
              Alert.alert('Success', 'Issue reported for review');
            }
          }
        }
      ],
      'plain-text'
    );
  };

  // Only show controls for subscription users (agents, sellers, landlords)
  const subscriptionRoles = ['agent', 'seller', 'landlord'];
  const canUseEnhancements = subscriptionRoles.includes(userRole.toLowerCase());

  if (!canUseEnhancements) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enhanced Features</Text>
      
      <View style={styles.controlsRow}>
        <TouchableOpacity 
          style={[styles.enhancedButton, !screenSharingEnabled && styles.disabledButton]}
          onPress={handleScreenShare}
        >
          <Text style={styles.buttonText}>
            {screenSharing ? '🔄 Stop Share' : '📺 Share Screen'}
          </Text>
          {!screenSharingEnabled && (
            <Text style={styles.comingSoonText}>Coming Soon</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.enhancedButton, !presentationEnabled && styles.disabledButton]}
          onPress={handlePresentationMode}
        >
          <Text style={styles.buttonText}>
            {presentationMode ? '📋 Exit Present' : '📋 Present'}
          </Text>
          {!presentationEnabled && (
            <Text style={styles.comingSoonText}>Coming Soon</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity 
          style={[styles.enhancedButton, !featureFlags.recordingMetadataEnabled && styles.disabledButton]}
          onPress={handleRecordingRequest}
        >
          <Text style={styles.buttonText}>📝 Record Meta</Text>
          {!featureFlags.recordingMetadataEnabled && (
            <Text style={styles.comingSoonText}>Coming Soon</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.enhancedButton, !featureFlags.enhancedModerationEnabled && styles.disabledButton]}
          onPress={handleEnhancedFlag}
        >
          <Text style={styles.buttonText}>⚠️ Report+</Text>
          {!featureFlags.enhancedModerationEnabled && (
            <Text style={styles.comingSoonText}>Coming Soon</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 8,
    marginTop: 16,
  },
  title: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  enhancedButton: {
    flex: 1,
    backgroundColor: '#444',
    padding: 8,
    borderRadius: 6,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#222',
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '500',
  },
  comingSoonText: {
    color: '#888',
    fontSize: 8,
    marginTop: 2,
  },
});