import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { colors, spacing, borderRadius } from '../theme/colors';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

const STATUS_COLORS: Record<string, string> = {
  INITIATED: '#5C5C7A',
  PENDING_PAYMENT: '#C9A84C',
  FUNDED: '#1B3A4B',
  CONFIRMED: '#2D6A4F',
  COMPLETED: '#2D6A4F',
  CANCELLED: '#C0392B',
  DISPUTED: '#C0392B',
  Verified: '#2D6A4F',
  Pending: '#C9A84C',
  Unverified: '#C0392B',
};

function formatNaira(amount: number) {
  return '₦' + amount.toLocaleString('en-NG', { maximumFractionDigits: 0 });
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statValue, color ? { color } : {}]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

type Props = { navigation: any };

export default function AgentDashboardScreen({ navigation }: Props) {
  const { user } = useUser();
  const [data, setData] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const token = await storage.getItem('sessionToken');
      const [dash, props] = await Promise.all([
        api.get<any>('/agent/dashboard', token || undefined),
        api.get<any>(`/properties?agentId=${user?.id}`, token || undefined),
      ]);
      setData(dash);
      setListings(Array.isArray(props) ? props : []);
    } catch {
      // fail silently
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Listing', `Delete "${title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          setDeletingId(id);
          try {
            const token = await storage.getItem('sessionToken');
            await api.delete(`/properties/${id}`, token || undefined);
            setListings(prev => prev.filter(p => p.id !== id));
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Failed to delete');
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!user || !['Agent', 'Seller', 'Landlord'].includes(user.role)) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Dashboard is only available for Agents, Sellers and Landlords.</Text>
      </View>
    );
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const { listingStats, dealStats, recentDeals } = data || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
    >
      <Text style={styles.greeting}>Welcome, {user.name?.split(' ')[0]} 👋</Text>

      {/* Listing Stats */}
      <Text style={styles.sectionTitle}>Listing Stats</Text>
      <View style={styles.statsRow}>
        <StatCard label="Total" value={listingStats?.total ?? 0} />
        <StatCard label="Verified" value={listingStats?.verified ?? 0} color={colors.success} />
        <StatCard label="Pending" value={listingStats?.pending ?? 0} color={colors.warning} />
        <StatCard label="Unverified" value={listingStats?.unverified ?? 0} color={colors.error} />
      </View>
      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('CreateProperty')}>
        <Text style={styles.actionBtnText}>+ New Listing</Text>
      </TouchableOpacity>

      {/* My Listings */}
      {listings.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>My Listings</Text>
          {listings.map((p: any) => (
            <View key={p.id} style={styles.listingCard}>
              <View style={styles.listingInfo}>
                <Text style={styles.listingTitle} numberOfLines={1}>{p.title}</Text>
                <Text style={styles.listingMeta}>{p.location} · {formatNaira(p.price)}</Text>
                <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[p.verified_status] ?? colors.gray[400]) + '20', alignSelf: 'flex-start', marginTop: 4 }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[p.verified_status] ?? colors.gray[600] }]}>{p.verified_status}</Text>
                </View>
              </View>
              <View style={styles.listingActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditProperty', { propertyId: p.id })}>
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(p.id, p.title)}
                  disabled={deletingId === p.id}
                >
                  {deletingId === p.id
                    ? <ActivityIndicator size="small" color={colors.error} />
                    : <Text style={styles.deleteBtnText}>Delete</Text>}
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </>
      )}

      {/* Deals */}
      <Text style={styles.sectionTitle}>My Deals</Text>
      <View style={styles.statsRow}>
        <StatCard label="Total" value={dealStats?.total ?? 0} />
        <StatCard label="Funded" value={dealStats?.funded ?? 0} color={colors.primary} />
        <StatCard label="Completed" value={dealStats?.completed ?? 0} color={colors.success} />
        <StatCard label="Cancelled" value={dealStats?.cancelled ?? 0} color={colors.error} />
      </View>
      {(dealStats?.totalValue ?? 0) > 0 && (
        <View style={styles.totalValueCard}>
          <Text style={styles.totalValueLabel}>Total Completed Value</Text>
          <Text style={styles.totalValueAmount}>{formatNaira(dealStats.totalValue)}</Text>
        </View>
      )}

      {/* Recent Deals */}
      <Text style={styles.sectionTitle}>Recent Deals</Text>
      {!recentDeals?.length ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No deals yet. Share your listings to get started.</Text>
        </View>
      ) : (
        recentDeals.map((deal: any) => (
          <TouchableOpacity
            key={deal.id}
            style={styles.dealCard}
            onPress={() => navigation.navigate('DealStatus', { dealId: deal.id })}
          >
            <View style={styles.dealCardTop}>
              <Text style={styles.dealProperty} numberOfLines={1}>
                {deal.properties?.title ?? 'Property'}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[deal.status] ?? colors.gray[400]) + '20' }]}>
                <Text style={[styles.statusText, { color: STATUS_COLORS[deal.status] ?? colors.gray[600] }]}>
                  {deal.status}
                </Text>
              </View>
            </View>
            <Text style={styles.dealMeta}>
              {deal.properties?.location ?? ''} · {deal.deal_type === 'escrow' ? 'Fund Protection' : 'Standard'}
            </Text>
            <View style={styles.dealCardBottom}>
              <Text style={styles.dealBuyer}>Buyer: {deal.users_deals_buyer_idTousers?.name ?? 'Unknown'}</Text>
              <Text style={styles.dealAmount}>{formatNaira(parseFloat(deal.amount))}</Text>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  greeting: { fontSize: 22, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.xl },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.md, marginTop: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.md, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text.primary },
  statLabel: { fontSize: 11, color: colors.text.secondary, marginTop: 2, textAlign: 'center' },
  actionBtn: {
    marginTop: spacing.md, backgroundColor: colors.primary,
    paddingVertical: spacing.md, borderRadius: borderRadius.sm, alignItems: 'center',
  },
  actionBtnText: { color: colors.surface, fontWeight: '600', fontSize: 15 },
  listingCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  listingInfo: { flex: 1, marginRight: spacing.sm },
  listingTitle: { fontSize: 14, fontWeight: '600', color: colors.text.primary },
  listingMeta: { fontSize: 12, color: colors.text.secondary, marginTop: 2 },
  listingActions: { flexDirection: 'column', gap: spacing.xs, alignItems: 'flex-end' },
  editBtn: {
    backgroundColor: colors.primary + '15', paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs, borderRadius: borderRadius.sm,
  },
  editBtnText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  deleteBtn: {
    backgroundColor: colors.error + '15', paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs, borderRadius: borderRadius.sm, minWidth: 60, alignItems: 'center',
  },
  deleteBtnText: { color: colors.error, fontSize: 13, fontWeight: '600' },
  totalValueCard: {
    marginTop: spacing.md, backgroundColor: colors.success + '15',
    borderRadius: borderRadius.md, padding: spacing.lg,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  totalValueLabel: { fontSize: 13, color: colors.success, fontWeight: '600' },
  totalValueAmount: { fontSize: 18, fontWeight: '700', color: colors.success },
  emptyCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.xl, alignItems: 'center',
  },
  emptyText: { color: colors.text.secondary, fontSize: 14, textAlign: 'center' },
  dealCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.lg, marginBottom: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  dealCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  dealProperty: { fontSize: 15, fontWeight: '600', color: colors.text.primary, flex: 1, marginRight: spacing.sm },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.sm },
  statusText: { fontSize: 11, fontWeight: '700' },
  dealMeta: { fontSize: 12, color: colors.text.secondary, marginBottom: spacing.sm },
  dealCardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dealBuyer: { fontSize: 13, color: colors.text.secondary },
  dealAmount: { fontSize: 15, fontWeight: '700', color: colors.primary },
});
