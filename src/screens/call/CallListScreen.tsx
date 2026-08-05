import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { CallSessionWithParticipants } from '../../types/call';
import { CallService } from '../../services/CallService';
import { CallRealtimeService } from '../../services/CallRealtimeService';
import { useUser } from '../../context/UserContext';

interface CallListScreenProps {
  navigation: any;
}

export const CallListScreen: React.FC<CallListScreenProps> = ({ navigation }) => {
  const { user } = useUser();
  const [activeCalls, setActiveCalls] = useState<CallSessionWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimeSubscriptionId, setRealtimeSubscriptionId] = useState<string>('');

  useEffect(() => {
    if (user) {
      loadActiveCalls();
      setupRealtimeSubscription();
    }

    return () => {
      if (realtimeSubscriptionId) {
        CallRealtimeService.unsubscribe(realtimeSubscriptionId);
      }
    };
  }, [user]);

  const loadActiveCalls = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const userCalls = await CallService.getUserActiveCalls(user.id);
      setActiveCalls(userCalls);
    } catch (error) {
      console.error('Failed to load active calls:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user) return;

    const subscriptionId = CallRealtimeService.subscribeToUserCalls(
      user.id,
      {
        onCallInvitation: (callSession) => {
          console.log('New call invitation:', callSession);
          loadActiveCalls(); // Reload calls
        },
        onCallStarted: (callSession) => {
          console.log('Call started:', callSession);
          loadActiveCalls();
        },
        onCallEnded: (callSession) => {
          console.log('Call ended:', callSession);
          loadActiveCalls();
        }
      }
    );
    
    setRealtimeSubscriptionId(subscriptionId);
  };

  const joinCall = (callSession: CallSessionWithParticipants) => {
    navigation.navigate('CallRoom', { 
      callSessionId: callSession.id,
      callType: callSession.type
    });
  };

  const getCallTypeIcon = (type: string) => {
    switch (type) {
      case '1v1_audio': return '📞';
      case '1v1_video': return '📹';
      case 'group_video': return '👥';
      default: return '📞';
    }
  };

  const getCallStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#28a745';
      case 'scheduled': return '#ffc107';
      case 'ended': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const renderCallItem = ({ item }: { item: CallSessionWithParticipants }) => {
    const isInitiator = item.initiatorUserId === user?.id;
    const canJoin = item.status === 'active';

    return (
      <TouchableOpacity 
        style={styles.callItem} 
        onPress={() => canJoin && joinCall(item)}
        disabled={!canJoin}
      >
        <View style={styles.callInfo}>
          <View style={styles.callHeader}>
            <Text style={styles.callIcon}>{getCallTypeIcon(item.type)}</Text>
            <Text style={styles.callType}>{item.type.replace('_', ' ').toUpperCase()}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getCallStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
            </View>
          </View>
          
          <Text style={styles.callDetails}>
            {isInitiator ? 'You initiated' : `Initiated by ${item.initiatorRole}`}
          </Text>
          
          <Text style={styles.participantCount}>
            {item.activeParticipants.length} active participants
          </Text>
          
          {item.propertyId && (
            <Text style={styles.contextInfo}>🏠 Property Call</Text>
          )}
          {item.dealId && (
            <Text style={styles.contextInfo}>📋 Deal Call</Text>
          )}
          
          <Text style={styles.callTime}>
            {item.startedAt ? item.startedAt.toLocaleTimeString() : 'Scheduled'}
          </Text>
        </View>
        
        {canJoin && (
          <View style={styles.joinButton}>
            <Text style={styles.joinButtonText}>Join</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading calls...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Active Calls</Text>
      </View>

      {activeCalls.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No active calls</Text>
          <Text style={styles.emptySubtext}>
            {CallService.getCallPermissions(user?.role || '', true).canInitiate
              ? 'Start a call from a chat or property'
              : 'You can join calls initiated by agents, sellers, or landlords'
            }
          </Text>
        </View>
      ) : (
        <FlatList
          data={activeCalls}
          renderItem={renderCallItem}
          keyExtractor={(item) => item.id}
          style={styles.callList}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  callList: {
    flex: 1,
  },
  callItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  callInfo: {
    flex: 1,
  },
  callHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  callIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  callType: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  callDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  participantCount: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  contextInfo: {
    fontSize: 12,
    color: '#007bff',
    marginBottom: 4,
  },
  callTime: {
    fontSize: 12,
    color: '#888',
  },
  joinButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
});