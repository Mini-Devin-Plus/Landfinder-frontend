import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  TextInput,
  Modal
} from 'react-native';
import { CallAuditService } from '../../services/CallAuditService';
import { CallSession } from '../../types/call';
import { CallModerationFlag, AdminNotification } from '../../types/admin';
import { useUser } from '../../context/UserContext';

export const AdminCallMonitorScreen: React.FC = () => {
  const { user } = useUser();
  const [activeCalls, setActiveCalls] = useState<CallSession[]>([]);
  const [callHistory, setCallHistory] = useState<CallSession[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [selectedAction, setSelectedAction] = useState<{
    type: 'terminate' | 'review_flag';
    callId?: string;
    flagId?: string;
    reason?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [calls, history, notifs] = await Promise.all([
        CallAuditService.getActiveCalls(),
        CallAuditService.getCallHistory(20),
        CallAuditService.getAdminNotifications(10)
      ]);
      
      setActiveCalls(calls);
      setCallHistory(history);
      setNotifications(notifs);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTerminateCall = (callId: string) => {
    Alert.prompt(
      'Terminate Call',
      'Enter reason for terminating this call:',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Terminate', 
          onPress: (reason) => {
            if (reason?.trim()) {
              setSelectedAction({ type: 'terminate', callId, reason: reason.trim() });
              setShowOTPModal(true);
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const handleOTPSubmit = async () => {
    if (!user || !selectedAction || !otpCode.trim()) return;

    try {
      setLoading(true);
      
      if (selectedAction.type === 'terminate' && selectedAction.callId) {
        await CallAuditService.terminateCall(
          user.id,
          selectedAction.callId,
          selectedAction.reason || 'Admin termination',
          otpCode.trim()
        );
        Alert.alert('Success', 'Call terminated successfully');
      } else if (selectedAction.type === 'review_flag' && selectedAction.flagId) {
        await CallAuditService.reviewModerationFlag(
          user.id,
          selectedAction.flagId,
          'resolved',
          otpCode.trim()
        );
        Alert.alert('Success', 'Flag reviewed successfully');
      }

      setShowOTPModal(false);
      setOtpCode('');
      setSelectedAction(null);
      loadData();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const renderActiveCall = ({ item }: { item: CallSession }) => (
    <View style={styles.callCard}>
      <View style={styles.callHeader}>
        <Text style={styles.callId}>Call: {item.id.slice(-8)}</Text>
        <Text style={styles.callType}>{item.type}</Text>
      </View>
      
      <Text style={styles.callInfo}>
        Initiator: {item.initiatorRole} • Started: {item.startedAt?.toLocaleTimeString()}
      </Text>
      
      {item.propertyId && (
        <Text style={styles.contextInfo}>🏠 Property: {item.propertyId}</Text>
      )}
      {item.dealId && (
        <Text style={styles.contextInfo}>📋 Deal: {item.dealId}</Text>
      )}
      
      <TouchableOpacity 
        style={styles.terminateButton}
        onPress={() => handleTerminateCall(item.id)}
      >
        <Text style={styles.terminateButtonText}>Terminate Call</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHistoryCall = ({ item }: { item: CallSession }) => (
    <View style={styles.historyCard}>
      <View style={styles.callHeader}>
        <Text style={styles.callId}>Call: {item.id.slice(-8)}</Text>
        <Text style={[styles.callStatus, { color: item.status === 'ended' ? '#666' : '#007bff' }]}>
          {item.status}
        </Text>
      </View>
      
      <Text style={styles.callInfo}>
        {item.initiatorRole} • {item.duration ? `${item.duration}s` : 'No duration'}
      </Text>
      
      <Text style={styles.timestamp}>
        {item.startedAt?.toLocaleString()}
      </Text>
    </View>
  );

  const renderNotification = ({ item }: { item: AdminNotification }) => (
    <View style={[styles.notificationCard, !item.isRead && styles.unreadNotification]}>
      <Text style={styles.notificationTitle}>{item.title}</Text>
      <Text style={styles.notificationMessage}>{item.message}</Text>
      <Text style={styles.notificationTime}>
        {item.createdAt.toLocaleString()}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.screenTitle}>Call Monitoring</Text>
      
      {/* Active Calls */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active Calls ({activeCalls.length})</Text>
        {activeCalls.length === 0 ? (
          <Text style={styles.emptyText}>No active calls</Text>
        ) : (
          <FlatList
            data={activeCalls}
            renderItem={renderActiveCall}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
          />
        )}
      </View>

      {/* Recent Notifications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Notifications</Text>
        <FlatList
          data={notifications.slice(0, 3)}
          renderItem={renderNotification}
          keyExtractor={(item) => item.id}
        />
      </View>

      {/* Call History */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Call History</Text>
        <FlatList
          data={callHistory.slice(0, 5)}
          renderItem={renderHistoryCall}
          keyExtractor={(item) => item.id}
        />
      </View>

      {/* OTP Modal */}
      <Modal
        visible={showOTPModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowOTPModal(false)}
      >
        <View style={styles.otpModal}>
          <Text style={styles.otpTitle}>Admin Action Verification</Text>
          <Text style={styles.otpMessage}>
            Enter OTP to confirm {selectedAction?.type === 'terminate' ? 'call termination' : 'flag review'}
          </Text>
          
          <TextInput
            style={styles.otpInput}
            value={otpCode}
            onChangeText={setOtpCode}
            placeholder="Enter 6-digit OTP"
            keyboardType="numeric"
            maxLength={6}
          />
          
          <View style={styles.otpButtons}>
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setShowOTPModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.confirmButton}
              onPress={handleOTPSubmit}
              disabled={loading || otpCode.length !== 6}
            >
              <Text style={styles.confirmButtonText}>
                {loading ? 'Processing...' : 'Confirm'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  callCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginRight: 12,
    width: 280,
    borderLeftWidth: 4,
    borderLeftColor: '#ff4444',
  },
  historyCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  notificationCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007bff',
  },
  unreadNotification: {
    borderLeftColor: '#ff4444',
    backgroundColor: '#fff8f8',
  },
  callHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  callId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  callType: {
    fontSize: 12,
    color: '#666',
    textTransform: 'uppercase',
  },
  callStatus: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  callInfo: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  contextInfo: {
    fontSize: 11,
    color: '#888',
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  terminateButton: {
    backgroundColor: '#ff4444',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  terminateButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 11,
    color: '#999',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  otpModal: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  otpTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    color: '#333',
  },
  otpMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  otpInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
  },
  otpButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    marginLeft: 8,
    borderRadius: 8,
    backgroundColor: '#007bff',
  },
  confirmButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});