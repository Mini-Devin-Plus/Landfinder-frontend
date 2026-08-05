import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { ChatRoomWithParticipants } from '../../types/chat';
import { ChatService } from '../../services/ChatService';
import { ChatRealtimeService } from '../../services/ChatRealtimeService';
import { useUser } from '../../context/UserContext';
import { FeatureFlagService } from '../../services/FeatureFlagService';
import { MVPComplianceNotice } from '../../components/mvp/MVPComplianceNotice';

interface ChatListScreenProps {
  navigation: any;
}

export const ChatListScreen: React.FC<ChatListScreenProps> = ({ navigation }) => {
  const { user } = useUser();
  const [chats, setChats] = useState<ChatRoomWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimeSubscriptionId, setRealtimeSubscriptionId] = useState<string>('');
  const [showComplianceNotice, setShowComplianceNotice] = useState(true);

  useEffect(() => {
    if (user) {
      loadChats();
      setupRealtimeSubscription();
    }

    return () => {
      if (realtimeSubscriptionId) {
        ChatRealtimeService.unsubscribe(realtimeSubscriptionId);
      }
    };
  }, [user]);

  const loadChats = async () => {
    if (!user) return;
    
    // Check if chat is enabled
    const featureCheck = FeatureFlagService.validateFeatureAccess('chat');
    if (!featureCheck.allowed) {
      console.warn('Chat disabled:', featureCheck.reason);
      return;
    }
    
    try {
      setLoading(true);
      const userChats = await ChatService.fetchUserChats(user.id);
      setChats(userChats);
    } catch (error) {
      console.error('Failed to load chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user) return;

    const subscriptionId = ChatRealtimeService.subscribeToUserChats(
      user.id,
      (chatUpdate) => {
        console.log('Chat list update:', chatUpdate);
        loadChats(); // Reload chats on update
      }
    );
    
    setRealtimeSubscriptionId(subscriptionId);
  };

  const navigateToChat = (chatRoom: ChatRoomWithParticipants) => {
    navigation.navigate('ChatRoom', { 
      chatRoomId: chatRoom.id,
      chatType: chatRoom.type,
      isPropertyLinked: chatRoom.isPropertyLinked
    });
  };

  const navigateToCreateGroup = () => {
    navigation.navigate('CreateGroupChat');
  };

  const renderChatItem = ({ item }: { item: ChatRoomWithParticipants }) => {
    const otherParticipants = item.participants?.filter(p => p.userId !== user?.id) || [];
    const chatTitle = item.type === 'direct' 
      ? `${otherParticipants[0]?.roleAtJoin || 'User'}` 
      : item.metadata?.name || 'Group Chat';

    return (
      <TouchableOpacity 
        style={styles.chatItem} 
        onPress={() => navigateToChat(item)}
      >
        <View style={styles.chatInfo}>
          <Text style={styles.chatTitle}>{chatTitle}</Text>
          <Text style={styles.chatSubtitle}>
            {item.type === 'group' && `${otherParticipants.length + 1} participants • `}
            {item.isPropertyLinked && 'Property Chat • '}
            {item.dealId && 'Deal Chat • '}
            {item.lastMessageAt?.toLocaleDateString()}
          </Text>
          {item.lastMessage && (
            <Text style={styles.lastMessage} numberOfLines={1}>
              {item.lastMessage.body}
            </Text>
          )}
        </View>
        <View style={styles.chatMeta}>
          <Text style={styles.chatType}>
            {item.type === 'direct' ? '💬' : '👥'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading chats...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
        <TouchableOpacity 
          style={styles.createGroupButton}
          onPress={navigateToCreateGroup}
        >
          <Text style={styles.createGroupText}>+ Group</Text>
        </TouchableOpacity>
      </View>

      {/* MVP Compliance Notice */}
      {showComplianceNotice && (
        <MVPComplianceNotice 
          type="admin_moderation" 
          onDismiss={() => setShowComplianceNotice(false)}
        />
      )}

      {chats.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No chats yet</Text>
          <Text style={styles.emptySubtext}>
            Start a conversation from a property or deal
          </Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          renderItem={renderChatItem}
          keyExtractor={(item) => item.id}
          style={styles.chatList}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createGroupButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  createGroupText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  chatList: {
    flex: 1,
  },
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  chatInfo: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  chatSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: '#888',
  },
  chatMeta: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatType: {
    fontSize: 20,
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