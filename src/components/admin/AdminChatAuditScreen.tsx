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
import { ChatAuditService } from '../../services/ChatAuditService';
import { ChatRoom, ChatMessage } from '../../types/chat';
import { useUser } from '../../context/UserContext';

interface ChatAuditData {
  room: ChatRoom;
  messageCount: number;
  participantCount: number;
  lastActivity: Date;
}

export const AdminChatAuditScreen: React.FC = () => {
  const { user } = useUser();
  const [propertyChats, setPropertyChats] = useState<ChatAuditData[]>([]);
  const [dealChats, setDealChats] = useState<ChatAuditData[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<{
    room: ChatRoom;
    messages: ChatMessage[];
    participantRoles: { [userId: string]: string };
  } | null>(null);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [statistics, setStatistics] = useState({
    totalRooms: 0,
    propertyLinkedRooms: 0,
    dealLinkedRooms: 0,
    totalMessages: 0,
    activeRooms: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [stats, recentActivity] = await Promise.all([
        ChatAuditService.getChatAuditOverview(),
        ChatAuditService.getRecentChatActivity(20)
      ]);
      
      setStatistics(stats);
      
      // Separate property and deal chats
      const propertyChatsData: ChatAuditData[] = [];
      const dealChatsData: ChatAuditData[] = [];
      
      recentActivity.forEach(activity => {
        const chatData: ChatAuditData = {
          room: {
            id: activity.roomId,
            type: activity.roomType,
            propertyId: activity.propertyId,
            dealId: activity.dealId,
            createdAt: activity.lastActivity,
            updatedAt: activity.lastActivity
          } as ChatRoom,
          messageCount: activity.messageCount,
          participantCount: activity.participantCount,
          lastActivity: activity.lastActivity
        };
        
        if (activity.propertyId) {
          propertyChatsData.push(chatData);
        } else if (activity.dealId) {
          dealChatsData.push(chatData);
        }
      });
      
      setPropertyChats(propertyChatsData);
      setDealChats(dealChatsData);
    } catch (error) {
      console.error('Failed to load chat audit data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewChatRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setShowOTPModal(true);
  };

  const handleOTPSubmit = async () => {
    if (!user || !selectedRoomId || !otpCode.trim()) return;

    try {
      setLoading(true);
      const roomData = await ChatAuditService.getChatRoomAudit(
        user.id,
        selectedRoomId,
        otpCode.trim()
      );
      
      setSelectedRoom(roomData);
      setShowOTPModal(false);
      setOtpCode('');
      setSelectedRoomId('');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to access chat room');
    } finally {
      setLoading(false);
    }
  };

  const renderChatItem = ({ item }: { item: ChatAuditData }) => (
    <TouchableOpacity 
      style={styles.chatCard}
      onPress={() => handleViewChatRoom(item.room.id)}
    >
      <View style={styles.chatHeader}>
        <Text style={styles.chatId}>Room: {item.room.id.slice(-8)}</Text>
        <Text style={styles.chatType}>{item.room.type}</Text>
      </View>
      
      <Text style={styles.chatInfo}>
        {item.messageCount} messages • {item.participantCount} participants
      </Text>
      
      {item.room.propertyId && (
        <Text style={styles.contextInfo}>🏠 Property: {item.room.propertyId}</Text>
      )}
      {item.room.dealId && (
        <Text style={styles.contextInfo}>📋 Deal: {item.room.dealId}</Text>
      )}
      
      <Text style={styles.timestamp}>
        Last activity: {item.lastActivity.toLocaleString()}
      </Text>
    </TouchableOpacity>
  );

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <View style={styles.messageCard}>
      <View style={styles.messageHeader}>
        <Text style={styles.messageUser}>
          {selectedRoom?.participantRoles[item.senderId] || 'Unknown'} User
        </Text>
        <Text style={styles.messageTime}>
          {item.createdAt.toLocaleTimeString()}
        </Text>
      </View>
      <Text style={styles.messageContent}>{item.content}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.screenTitle}>Chat Audit</Text>
      
      {/* Statistics */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{statistics.totalRooms}</Text>
          <Text style={styles.statLabel}>Total Rooms</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{statistics.propertyLinkedRooms}</Text>
          <Text style={styles.statLabel}>Property Chats</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{statistics.dealLinkedRooms}</Text>
          <Text style={styles.statLabel}>Deal Chats</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{statistics.totalMessages}</Text>
          <Text style={styles.statLabel}>Messages</Text>
        </View>
      </View>

      {/* Property Chats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Property-Linked Chats ({propertyChats.length})</Text>
        {propertyChats.length === 0 ? (
          <Text style={styles.emptyText}>No property chats found</Text>
        ) : (
          <FlatList
            data={propertyChats.slice(0, 5)}
            renderItem={renderChatItem}
            keyExtractor={(item) => item.room.id}
          />
        )}
      </View>

      {/* Deal Chats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Deal-Linked Chats ({dealChats.length})</Text>
        {dealChats.length === 0 ? (
          <Text style={styles.emptyText}>No deal chats found</Text>
        ) : (
          <FlatList
            data={dealChats.slice(0, 5)}
            renderItem={renderChatItem}
            keyExtractor={(item) => item.room.id}
          />
        )}
      </View>

      {/* OTP Modal */}
      <Modal
        visible={showOTPModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowOTPModal(false)}
      >
        <View style={styles.otpModal}>
          <Text style={styles.otpTitle}>Chat Audit Access</Text>
          <Text style={styles.otpMessage}>
            Enter OTP to access chat room audit data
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
                {loading ? 'Accessing...' : 'Access'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Chat Room Detail Modal */}
      <Modal
        visible={!!selectedRoom}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setSelectedRoom(null)}
      >
        {selectedRoom && (
          <View style={styles.roomModal}>
            <View style={styles.roomHeader}>
              <TouchableOpacity onPress={() => setSelectedRoom(null)}>
                <Text style={styles.closeButton}>Close</Text>
              </TouchableOpacity>
              <Text style={styles.roomTitle}>Chat Room Audit</Text>
              <View />
            </View>
            
            <View style={styles.roomInfo}>
              <Text style={styles.roomInfoText}>
                Room: {selectedRoom.room.id.slice(-8)} • Type: {selectedRoom.room.type}
              </Text>
              {selectedRoom.room.propertyId && (
                <Text style={styles.roomInfoText}>🏠 Property: {selectedRoom.room.propertyId}</Text>
              )}
              {selectedRoom.room.dealId && (
                <Text style={styles.roomInfoText}>📋 Deal: {selectedRoom.room.dealId}</Text>
              )}
            </View>
            
            <FlatList
              data={selectedRoom.messages}
              renderItem={renderMessage}
              keyExtractor={(item) => item.id}
              style={styles.messagesList}
            />
          </View>
        )}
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
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 2,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#007bff',
  },
  statLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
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
  chatCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007bff',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chatId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  chatType: {
    fontSize: 12,
    color: '#666',
    textTransform: 'uppercase',
  },
  chatInfo: {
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
  roomModal: {
    flex: 1,
    backgroundColor: '#fff',
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    fontSize: 16,
    color: '#007bff',
  },
  roomTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  roomInfo: {
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  roomInfoText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  messagesList: {
    flex: 1,
    padding: 16,
  },
  messageCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  messageUser: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007bff',
  },
  messageTime: {
    fontSize: 11,
    color: '#999',
  },
  messageContent: {
    fontSize: 14,
    color: '#333',
  },
});