import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { ChatEntryService } from '../../services/ChatEntryService';
import { CallService } from '../../services/CallService';
import { useUser } from '../../context/UserContext';

interface PropertyChatButtonProps {
  propertyId: string;
  propertyOwnerId: string;
  propertyOwnerRole: 'agent' | 'seller' | 'landlord';
  onChatOpened: (chatRoomId: string) => void;
  onCallStarted?: (callSessionId: string) => void;
}

export const PropertyChatButton: React.FC<PropertyChatButtonProps> = ({
  propertyId,
  propertyOwnerId,
  propertyOwnerRole,
  onChatOpened,
  onCallStarted
}) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const buttonConfig = ChatEntryService.getPropertyChatButtonConfig(
    user.id,
    propertyOwnerId,
    user.role,
    propertyOwnerRole
  );

  if (!buttonConfig.showButton) return null;

  const handlePress = async () => {
    setLoading(true);
    
    try {
      const result = await ChatEntryService.openPropertyChat(
        user.id,
        propertyId,
        propertyOwnerId,
        propertyOwnerRole
      );

      if (result.success && result.chatRoomId) {
        onChatOpened(result.chatRoomId);
      } else {
        Alert.alert('Error', result.error || 'Failed to open chat');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open property chat');
    } finally {
      setLoading(false);
    }
  };

  const handleCallPress = async (callType: '1v1_audio' | '1v1_video') => {
    if (!user) return;

    // Check call permissions
    const permissions = CallService.getCallPermissions(user.role, true); // Assume subscription check done elsewhere
    
    if (!permissions.canInitiate) {
      Alert.alert('Call Not Available', permissions.reason || 'You cannot initiate calls');
      return;
    }

    setLoading(true);
    
    try {
      const result = await CallService.initiateCall(
        user.id,
        user.role,
        callType,
        [propertyOwnerId],
        { propertyId }
      );

      if (result.success && result.callSession) {
        onCallStarted?.(result.callSession.id);
      } else {
        Alert.alert('Error', result.error || 'Failed to start call');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to start call');
    } finally {
      setLoading(false);
    }
  };

  const showCallOptions = () => {
    const permissions = CallService.getCallPermissions(user.role, true);
    
    if (!permissions.canInitiate) {
      Alert.alert('Call Not Available', permissions.reason || 'You cannot initiate calls');
      return;
    }

    Alert.alert(
      'Start Call',
      'Choose call type:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '📞 Audio Call', onPress: () => handleCallPress('1v1_audio') },
        { text: '📹 Video Call', onPress: () => handleCallPress('1v1_video') }
      ]
    );
  };

  return (
    <>
      <TouchableOpacity 
        style={styles.chatButton}
        onPress={handlePress}
        disabled={loading}
      >
        <Text style={styles.chatButtonText}>
          {loading ? 'Opening...' : buttonConfig.buttonText}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.chatButton, styles.callButton]}
        onPress={showCallOptions}
        disabled={loading}
      >
        <Text style={styles.chatButtonText}>
          📞 Call {propertyOwnerRole}
        </Text>
      </TouchableOpacity>
    </>
  );
};

interface DealChatButtonProps {
  dealId: string;
  dealType: 'escrow' | 'standard';
  dealState: string;
  buyerId: string;
  sellerId: string;
  propertyId?: string;
  onChatOpened: (chatRoomId: string) => void;
  onCallStarted?: (callSessionId: string) => void;
}

export const DealChatButton: React.FC<DealChatButtonProps> = ({
  dealId,
  dealType,
  dealState,
  buyerId,
  sellerId,
  propertyId,
  onChatOpened,
  onCallStarted
}) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const buttonConfig = ChatEntryService.getDealChatButtonConfig(
    user.id,
    buyerId,
    sellerId,
    dealState
  );

  if (!buttonConfig.showButton) return null;

  const handlePress = async () => {
    // Show warning about chat limitations
    if (buttonConfig.warningText) {
      Alert.alert(
        'Deal Chat',
        buttonConfig.warningText,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: openDealChat }
        ]
      );
    } else {
      openDealChat();
    }
  };

  const openDealChat = async () => {
    setLoading(true);
    
    try {
      const result = await ChatEntryService.openDealChat(
        user.id,
        dealId,
        dealType,
        buyerId,
        sellerId,
        propertyId
      );

      if (result.success && result.chatRoomId) {
        onChatOpened(result.chatRoomId);
      } else {
        Alert.alert('Error', result.error || 'Failed to open deal chat');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open deal chat');
    } finally {
      setLoading(false);
    }
  };

  const handleDealCall = async (callType: '1v1_audio' | '1v1_video') => {
    if (!user) return;

    const permissions = CallService.getCallPermissions(user.role, true);
    
    if (!permissions.canInitiate) {
      Alert.alert('Call Not Available', permissions.reason || 'You cannot initiate calls');
      return;
    }

    const otherUserId = user.id === buyerId ? sellerId : buyerId;
    
    setLoading(true);
    
    try {
      const result = await CallService.initiateCall(
        user.id,
        user.role,
        callType,
        [otherUserId],
        { dealId, propertyId }
      );

      if (result.success && result.callSession) {
        onCallStarted?.(result.callSession.id);
      } else {
        Alert.alert('Error', result.error || 'Failed to start call');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to start call');
    } finally {
      setLoading(false);
    }
  };

  const showDealCallOptions = () => {
    const permissions = CallService.getCallPermissions(user.role, true);
    
    if (!permissions.canInitiate) {
      Alert.alert('Call Not Available', permissions.reason || 'You cannot initiate calls');
      return;
    }

    Alert.alert(
      'Deal Call',
      'Start a call to discuss this deal:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '📞 Audio Call', onPress: () => handleDealCall('1v1_audio') },
        { text: '📹 Video Call', onPress: () => handleDealCall('1v1_video') }
      ]
    );
  };

  return (
    <>
      <TouchableOpacity 
        style={[styles.chatButton, styles.dealChatButton]}
        onPress={handlePress}
        disabled={loading}
      >
        <Text style={styles.chatButtonText}>
          {loading ? 'Opening...' : buttonConfig.buttonText}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.chatButton, styles.callButton]}
        onPress={showDealCallOptions}
        disabled={loading}
      >
        <Text style={styles.chatButtonText}>
          📞 Deal Call
        </Text>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  chatButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 4,
  },
  dealChatButton: {
    backgroundColor: '#28a745',
  },
  callButton: {
    backgroundColor: '#6f42c1',
  },
  chatButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});