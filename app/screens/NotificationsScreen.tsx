import React, { useState, useCallback, Platform } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getNotifications, markRead, markAllRead } from '../services/notificationService';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

const TYPE_ICONS: Record<string, string> = {
  deal_update: '🤝',
  new_message: '💬',
  review_received: '⭐',
  deal_completed: '✅',
  enquiry_received: '📩',
  saved_search_match: '🔔',
};

type Props = { navigation: any };

export default function NotificationsScreen({ navigation }: Props) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await getNotifications(token);
      setNotifications(data.notifications);
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleTap = async (item: any) => {
    // Mark read
    if (!item.is_read) {
      const token = await storage.getItem('sessionToken');
      if (token) await markRead(item.id, token).catch(() => {});
      setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, is_read: true } : n));
    }
    // Navigate based on data payload
    const data = item.data || {};
    if (data.dealId) {
      navigation.navigate('Home', { screen: 'HomeMain' });
      setTimeout(() => navigation.navigate('DealStatus', { dealId: data.dealId }), 100);
    } else if (data.roomId) {
      navigation.navigate('Home', { screen: 'HomeMain' });
      setTimeout(() => navigation.navigate('ChatRoom', { chatRoomId: data.roomId, chatType: 'direct', roomTitle: 'Chat', propertyId: data.propertyId }), 100);
    } else if (data.propertyId) {
      navigation.navigate('Home', { screen: 'HomeMain' });
      setTimeout(() => navigation.navigate('PropertyDetails', { propertyId: data.propertyId }), 100);
    }
  };

  const handleMarkAllRead = async () => {
    setMarking(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      await markAllRead(token);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } finally {
      setMarking(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Notifications{unreadCount > 0 ? <Text style={styles.headerBadge}> {unreadCount}</Text> : null}
        </Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead} disabled={marking}>
            <Text style={styles.markAllText}>{marking ? '...' : 'Mark all read'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {notifications.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptyText}>Deal updates, messages and reviews will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, !item.is_read && styles.itemUnread]}
              onPress={() => handleTap(item)}
              activeOpacity={0.7}
            >
              <Text style={styles.itemIcon}>{TYPE_ICONS[item.type] || '🔔'}</Text>
              <View style={styles.itemContent}>
                <View style={styles.itemRow}>
                  <Text style={[styles.itemTitle, !item.is_read && styles.itemTitleUnread]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {!item.is_read && <View style={styles.dot} />}
                </View>
                <Text style={styles.itemBody}>{item.body}</Text>
                <Text style={styles.itemTime}>
                  {item.created_at ? new Date(item.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={{ paddingBottom: spacing.xxxl }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.text.primary },
  headerBadge: { color: colors.error, fontSize: 16, fontWeight: '700' },
  markAllText: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xxxl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  emptyText: { fontSize: 14, color: colors.text.secondary, textAlign: 'center', lineHeight: 20 },
  item: { flexDirection: 'row', padding: spacing.xl, backgroundColor: colors.surface },
  itemUnread: { backgroundColor: colors.primary + '08' },
  itemIcon: { fontSize: 24, marginRight: spacing.lg, marginTop: 2 },
  itemContent: { flex: 1 },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: colors.text.secondary, flex: 1 },
  itemTitleUnread: { color: colors.text.primary },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginLeft: spacing.sm },
  itemBody: { fontSize: 14, color: colors.text.secondary, lineHeight: 20, marginBottom: 4 },
  itemTime: { fontSize: 12, color: colors.text.light },
  separator: { height: 1, backgroundColor: colors.border },
});
