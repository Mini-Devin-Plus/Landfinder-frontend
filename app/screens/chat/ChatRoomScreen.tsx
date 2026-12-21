import React, { useState, useEffect, useRef, useCallback, Platform } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, ActivityIndicator
} from 'react-native';
import { useUser } from '../../context/UserContext';
import { getMessages, sendMessageREST, connectSocket, getSocket } from '../../services/chatService';
import { NativeStorage } from '../../services/storage.native';
import { WebStorage } from '../../services/storage.web';
import { colors, spacing, borderRadius } from '../../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props {
  route: { params: { chatRoomId: string; chatType: string; roomTitle: string; propertyId?: string } };
  navigation: any;
}

interface Message {
  id: string;
  body: string;
  sender_id: string;
  senderName?: string;
  senderRole?: string;
  created_at: string;
  message_type?: string;
}

export const ChatRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const { chatRoomId, chatType, roomTitle } = route.params;
  const { user } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const scrollToBottom = () => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const loadMessages = useCallback(async (tok: string) => {
    try {
      const data = await getMessages(tok, chatRoomId);
      setMessages(data.messages || []);
      scrollToBottom();
    } catch (err: any) {
      console.error('[CHAT] Failed to load messages:', err.message);
    } finally {
      setLoading(false);
    }
  }, [chatRoomId]);

  useEffect(() => {
    const init = async () => {
      const tok = await storage.getItem('sessionToken');
      if (!tok) return;
      setToken(tok);

      // Connect socket if not already connected
      const sock = connectSocket(tok);
      await loadMessages(tok);

      // Listen for new messages in this room
      sock.on('new_message', (msg: any) => {
        if (msg.roomId === chatRoomId) {
          setMessages(prev => {
            // Avoid duplicates
            if (prev.find(m => m.id === msg.id)) return prev;
            return [...prev, {
              id: msg.id,
              body: msg.body,
              sender_id: msg.senderId,
              senderName: msg.senderName,
              senderRole: msg.senderRole,
              created_at: msg.createdAt,
            }];
          });
          scrollToBottom();
        }
      });
    };

    init();

    return () => {
      getSocket()?.off('new_message');
    };
  }, [chatRoomId, loadMessages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || sending || !token) return;
    const body = newMessage.trim();
    setNewMessage('');
    setSending(true);

    try {
      const sock = getSocket();
      if (sock?.connected) {
        // Send via socket for real-time delivery
        sock.emit('send_message', { roomId: chatRoomId, body }, (ack: any) => {
          if (ack?.error) {
            setNewMessage(body);
            console.error('[CHAT] Socket send failed:', ack.error);
          }
        });
      } else {
        // Fallback to REST if socket disconnected
        const data = await sendMessageREST(token, chatRoomId, body);
        setMessages(prev => [...prev, {
          id: data.message.id,
          body: data.message.body,
          sender_id: data.message.sender_id,
          senderName: data.message.users?.name,
          senderRole: data.message.users?.role,
          created_at: data.message.created_at,
        }]);
        scrollToBottom();
      }
    } catch (err: any) {
      setNewMessage(body);
      console.error('[CHAT] Send failed:', err.message);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwn = item.sender_id === user?.id;
    return (
      <View style={[styles.msgRow, isOwn ? styles.msgRowOwn : styles.msgRowOther]}>
        {!isOwn && (
          <Text style={styles.senderName}>{item.senderName || item.senderRole || 'User'}</Text>
        )}
        <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
          <Text style={[styles.msgText, isOwn ? styles.msgTextOwn : styles.msgTextOther]}>
            {item.body}
          </Text>
          <Text style={[styles.msgTime, isOwn ? styles.msgTimeOwn : styles.msgTimeOther]}>
            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{roomTitle}</Text>
          <Text style={styles.headerSub}>{chatType === 'group' ? 'Group Chat' : 'Direct Message'}</Text>
        </View>
      </View>

      {/* Messages */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={scrollToBottom}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No messages yet. Say hello! 👋</Text>
            </View>
          }
        />
      )}

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type a message..."
          placeholderTextColor={colors.text.light}
          multiline
          maxLength={1000}
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!newMessage.trim() || sending) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!newMessage.trim() || sending}
        >
          {sending
            ? <ActivityIndicator size="small" color={colors.surface} />
            : <Text style={styles.sendText}>Send</Text>
          }
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.primary,
    paddingTop: spacing.xl,
  },
  backBtn: { marginRight: spacing.md, padding: spacing.sm },
  backText: { fontSize: 22, color: colors.surface },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.surface },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  messagesList: { padding: spacing.md, paddingBottom: spacing.xl },
  msgRow: { marginVertical: 4, maxWidth: '80%' },
  msgRowOwn: { alignSelf: 'flex-end' },
  msgRowOther: { alignSelf: 'flex-start' },
  senderName: { fontSize: 11, color: colors.text.secondary, marginBottom: 2, marginLeft: spacing.sm },
  bubble: { padding: spacing.md, borderRadius: borderRadius.lg },
  bubbleOwn: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  msgText: { fontSize: 15, lineHeight: 20 },
  msgTextOwn: { color: colors.surface },
  msgTextOther: { color: colors.text.primary },
  msgTime: { fontSize: 10, marginTop: 4 },
  msgTimeOwn: { color: 'rgba(255,255,255,0.6)', textAlign: 'right' },
  msgTimeOther: { color: colors.text.light },
  emptyText: { fontSize: 14, color: colors.text.secondary, textAlign: 'center' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    maxHeight: 100,
    fontSize: 15,
    color: colors.text.primary,
    backgroundColor: '#F8F9FA',
  },
  sendBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 20,
    minWidth: 64,
    alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.gray?.[300] || '#ccc' },
  sendText: { color: colors.surface, fontWeight: '700', fontSize: 14 },
});
