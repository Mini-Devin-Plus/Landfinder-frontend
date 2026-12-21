import React, { useState, useEffect, useCallback, Platform } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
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
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await getNotifications(token);
      setNotifications(data.notifications);
    } catch (err) {
      console.error('[Notifications] load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleMarkRead = async (id: string) => {
    const token = await storage.getItem('sessionToken');
    if (!token) return;
    await markRead(id, token);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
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
      {/* Header row */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Notifications {unreadCount > 0 ? <Text style={styles.badge}> {unreadCount} </Text> : null}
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
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, !item.is_read && styles.itemUnread]}
              onPress={() => !item.is_read && handleMarkRead(item.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.itemIcon}>{TYPE_ICONS[item.type] || '🔔'}</Text>
              <View style={styles.itemContent}>
                <View style={styles.itemRow}>
                  <Text style={[styles.itemTitle, !item.is_read && styles.itemTitleUnread]}>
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
  badge: { backgroundColor: colors.error, color: colors.surface, fontSize: 13, fontWeight: '700', borderRadius: 10, paddingHorizontal: 6 },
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
