import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useUser } from '../../context/UserContext';
import { getRooms, connectSocket, getSocket } from '../../services/chatService';
import { NativeStorage } from '../../services/storage.native';
import { WebStorage } from '../../services/storage.web';
import { colors, spacing, borderRadius } from '../../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props { navigation: any; }

export const ChatListScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useUser();
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRooms = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await getRooms(token);
      setRooms(data.rooms || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadRooms();

    // Listen for new messages to refresh room list
    const sock = getSocket();
    if (sock) {
      sock.on('new_message', () => loadRooms());
      return () => { sock.off('new_message'); };
    }
  }, [user, loadRooms]);

  const getRoomTitle = (room: any) => {
    if (room.type === 'group') return room.name || 'Group Chat';
    const other = room.other_participants?.[0];
    return other ? `${other.name} (${other.role})` : 'Chat';
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
  };

  const renderRoom = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.roomItem}
      onPress={() => navigation.navigate('ChatRoom', {
        chatRoomId: item.id,
        chatType: item.type,
        roomTitle: getRoomTitle(item),
        propertyId: item.property_id,
      })}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.type === 'group' ? '👥' : getRoomTitle(item).charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.roomInfo}>
        <View style={styles.roomHeader}>
          <Text style={styles.roomTitle} numberOfLines={1}>{getRoomTitle(item)}</Text>
          <Text style={styles.roomTime}>{formatTime(item.last_message?.created_at || item.updated_at)}</Text>
        </View>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.last_message?.body || 'No messages yet'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadRooms} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : rooms.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySubtitle}>Start a conversation from a property listing</Text>
        </View>
      ) : (
        <FlatList
          data={rooms}
          renderItem={renderRoom}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    padding: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: colors.text.primary },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  list: { paddingVertical: spacing.sm },
  roomItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: 20, color: colors.primary, fontWeight: '700' },
  roomInfo: { flex: 1 },
  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  roomTitle: { fontSize: 15, fontWeight: '600', color: colors.text.primary, flex: 1, marginRight: spacing.sm },
  roomTime: { fontSize: 12, color: colors.text.light },
  lastMessage: { fontSize: 13, color: colors.text.secondary },
  errorText: { color: colors.error, fontSize: 15, marginBottom: spacing.md, textAlign: 'center' },
  retryBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: borderRadius.md },
  retryText: { color: colors.surface, fontWeight: '600' },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  emptySubtitle: { fontSize: 14, color: colors.text.secondary, textAlign: 'center' },
});
