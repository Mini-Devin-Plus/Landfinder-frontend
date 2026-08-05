import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  Alert,
  SafeAreaView,
  AppState
} from 'react-native';
import { CallSessionWithParticipants, CallParticipant } from '../../types/call';
import { CallService } from '../../services/CallService';
import { CallRealtimeService } from '../../services/CallRealtimeService';
import { useUser } from '../../context/UserContext';
import { DailyVideoView } from '../../components/call/DailyVideoView';
import { EnhancedCallControls } from '../../components/call/EnhancedCallControls';
import { FeatureFlagService } from '../../services/FeatureFlagService';
import { MVPComplianceNotice } from '../../components/mvp/MVPComplianceNotice';

interface CallRoomScreenProps {
  route: {
    params: {
      callSessionId: string;
      callType: string;
    };
  };
  navigation: any;
}

export const CallRoomScreen: React.FC<CallRoomScreenProps> = ({ route, navigation }) => {
  const { callSessionId, callType } = route.params;
  const { user } = useUser();
  const [callSession, setCallSession] = useState<CallSessionWithParticipants | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(callType.includes('video'));
  const [isJoined, setIsJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [realtimeSubscriptionId, setRealtimeSubscriptionId] = useState<string>('');
  const [showCallNotice, setShowCallNotice] = useState(true);

  useEffect(() => {
    if (user) {
      loadCallSession();
      setupRealtimeSubscription();
      joinCall();
    }

    // Handle app state changes
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'background' && isJoined) {
        // Auto-leave when app goes to background
        leaveCall();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
      if (realtimeSubscriptionId) {
        CallRealtimeService.unsubscribe(realtimeSubscriptionId);
      }
      if (isJoined) {
        leaveCall();
      }
    };
  }, [user, callSessionId]);

  const loadCallSession = async () => {
    try {
      const session = await CallService.getCallSession(callSessionId);
      setCallSession(session);
    } catch (error) {
      console.error('Failed to load call session:', error);
      Alert.alert('Error', 'Failed to load call session');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user) return;

    const subscriptionId = CallRealtimeService.subscribeToCallSession(
      callSessionId,
      user.id,
      {
        onParticipantJoined: (participant) => {
          console.log('Participant joined:', participant);
          loadCallSession();
        },
        onParticipantLeft: (participant) => {
          console.log('Participant left:', participant);
          loadCallSession();
        },
        onCallEnded: (callSession) => {
          console.log('Call ended:', callSession);
          Alert.alert('Call Ended', 'The call has been ended by the host');
          navigation.goBack();
        },
        onMediaToggled: (participant, mediaType, enabled) => {
          console.log(`${participant.userId} ${enabled ? 'enabled' : 'disabled'} ${mediaType}`);
        }
      }
    );
    
    setRealtimeSubscriptionId(subscriptionId);
  };

  const joinCall = async () => {
    if (!user) return;

    try {
      const result = await CallService.joinCall(callSessionId, user.id, user.role);
      if (result.success) {
        setIsJoined(true);
        console.log('Joined call with token:', result.authToken);
      } else {
        Alert.alert('Error', result.error || 'Failed to join call');
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to join call');
      navigation.goBack();
    }
  };

  const leaveCall = async () => {
    if (!user || !isJoined) return;

    try {
      await CallService.leaveCall(callSessionId, user.id, user.role);
      setIsJoined(false);
    } catch (error) {
      console.error('Failed to leave call:', error);
    }
  };

  const endCall = async () => {
    if (!user) return;

    Alert.alert(
      'End Call',
      'Are you sure you want to end this call for everyone?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'End Call', 
          style: 'destructive',
          onPress: async () => {
            try {
              await CallService.endCall(callSessionId, user.id, user.role);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Failed to end call');
            }
          }
        }
      ]
    );
  };

  const toggleAudio = async () => {
    if (!user) return;

    const newState = !isAudioEnabled;
    setIsAudioEnabled(newState);
    
    try {
      await CallService.toggleMedia(callSessionId, user.id, user.role, 'audio', newState);
    } catch (error) {
      console.error('Failed to toggle audio:', error);
      setIsAudioEnabled(!newState);
    }
  };

  const toggleVideo = async () => {
    if (!user) return;

    const newState = !isVideoEnabled;
    setIsVideoEnabled(newState);
    
    try {
      await CallService.toggleMedia(callSessionId, user.id, user.role, 'video', newState);
    } catch (error) {
      console.error('Failed to toggle video:', error);
      setIsVideoEnabled(!newState);
    }
  };

  const handleFlagCall = () => {
    Alert.prompt(
      'Flag Call',
      'Report inappropriate behavior or dispute:',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Flag', 
          onPress: async (reason) => {
            if (reason?.trim() && user) {
              try {
                await CallService.flagCall(
                  callSessionId,
                  user.id,
                  'dispute',
                  reason.trim()
                );
                Alert.alert('Success', 'Call has been flagged for review');
              } catch (error) {
                Alert.alert('Error', 'Failed to flag call');
              }
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const handleLeaveCall = async () => {
    await leaveCall();
    navigation.goBack();
  };

  const renderParticipant = (participant: CallParticipant) => {
    const isCurrentUser = participant.userId === user?.id;
    
    return (
      <DailyVideoView
        key={participant.id}
        participantId={participant.id}
        isLocal={isCurrentUser}
        audioEnabled={participant.audioEnabled}
        videoEnabled={participant.videoEnabled}
        userRole={participant.userRole}
        style={styles.participantCard}
      />
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Joining call...</Text>
      </SafeAreaView>
    );
  }

  if (!callSession) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Call session not found</Text>
      </SafeAreaView>
    );
  }

  const isInitiator = callSession.initiatorUserId === user?.id;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.callType}>{callType.replace('_', ' ').toUpperCase()}</Text>
        <Text style={styles.callStatus}>{callSession.status.toUpperCase()}</Text>
      </View>

      <View style={styles.participantsContainer}>
        <Text style={styles.participantsTitle}>
          Participants ({callSession.activeParticipants.length})
        </Text>
        <View style={styles.participantsGrid}>
          {callSession.activeParticipants.map(renderParticipant)}
        </View>
        
        {callSession.activeParticipants.length === 0 && (
          <View style={styles.emptyParticipants}>
            <Text style={styles.emptyText}>Waiting for participants...</Text>
          </View>
        )}
      </View>

      <View style={styles.controlsContainer}>
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: isAudioEnabled ? '#28a745' : '#dc3545' }]}
          onPress={toggleAudio}
        >
          <Text style={styles.controlButtonText}>
            {isAudioEnabled ? '🎤' : '🔇'}
          </Text>
        </TouchableOpacity>

        {callType.includes('video') && (
          <TouchableOpacity 
            style={[styles.controlButton, { backgroundColor: isVideoEnabled ? '#28a745' : '#dc3545' }]}
            onPress={toggleVideo}
          >
            <Text style={styles.controlButtonText}>
              {isVideoEnabled ? '📹' : '📵'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={[styles.controlButton, styles.leaveButton]}
          onPress={handleLeaveCall}
        >
          <Text style={styles.controlButtonText}>📞</Text>
        </TouchableOpacity>

        {isInitiator && (
          <TouchableOpacity 
            style={[styles.controlButton, styles.endButton]}
            onPress={endCall}
          >
            <Text style={styles.controlButtonText}>⏹️</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={[styles.controlButton, styles.flagButton]}
          onPress={handleFlagCall}
        >
          <Text style={styles.controlButtonText}>🚩</Text>
        </TouchableOpacity>
      </View>

      {/* Enhanced Call Controls (optional features) */}
      <EnhancedCallControls
        callSessionId={callSessionId}
        userId={user?.id || ''}
        userRole={user?.role || ''}
        isInitiator={isInitiator}
        onFeatureUsed={(feature) => console.log('Enhanced feature used:', feature)}
      />

      <View style={styles.callInfo}>
        {callSession.propertyId && (
          <Text style={styles.contextInfo}>🏠 Property Call</Text>
        )}
        {callSession.dealId && (
          <Text style={styles.contextInfo}>📋 Deal Call</Text>
        )}
        <Text style={styles.callTime}>
          Started: {callSession.startedAt?.toLocaleTimeString()}
        </Text>
        
        {/* MVP Compliance Notice */}
        {showCallNotice && (
          <MVPComplianceNotice 
            type="call_recording" 
            onDismiss={() => setShowCallNotice(false)}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  callType: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  callStatus: {
    fontSize: 16,
    color: '#28a745',
  },
  participantsContainer: {
    flex: 1,
    padding: 20,
  },
  participantsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  participantsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  participantCard: {
    flex: 1,
    minWidth: 150,
    maxWidth: '48%',
    aspectRatio: 1,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 20,
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlButtonText: {
    fontSize: 24,
  },
  leaveButton: {
    backgroundColor: '#ffc107',
  },
  endButton: {
    backgroundColor: '#dc3545',
  },
  flagButton: {
    backgroundColor: '#ff8c00',
  },
  emptyParticipants: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    fontStyle: 'italic',
  },
  callInfo: {
    padding: 20,
    alignItems: 'center',
  },
  contextInfo: {
    color: '#007bff',
    fontSize: 14,
    marginBottom: 4,
  },
  callTime: {
    color: '#888',
    fontSize: 12,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 18,
    color: '#fff',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 18,
    color: '#dc3545',
  },
});