import React, { useState, useEffect, Platform } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Animated,
} from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, borderRadius, spacing } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props {
  route?: { params?: { agentId?: string; agentName?: string; trustLevel?: string } };
  navigation: any;
}

// ─── Trust Score ────────────────────────────────────────────────────────────
function computeTrustScore(tier: string, avgRating: number, totalReviews: number): number {
  const tierScore = tier === 'Gold' ? 40 : tier === 'Silver' ? 25 : tier === 'Bronze' ? 15 : 0;
  const ratingScore = Math.round((avgRating / 5) * 40);
  const reviewScore = Math.min(totalReviews * 2, 20); // max 20 pts from reviews
  return Math.min(tierScore + ratingScore + reviewScore, 100);
}

function trustScoreLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: 'Highly Trusted', color: colors.success };
  if (score >= 60) return { label: 'Trusted', color: '#2D6A4F' };
  if (score >= 40) return { label: 'Moderate', color: colors.warning };
  if (score >= 20) return { label: 'Low Trust', color: '#E67E22' };
  return { label: 'Unverified', color: colors.error };
}

// ─── Stars ───────────────────────────────────────────────────────────────────
function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = rating >= i;
        const half = !filled && rating >= i - 0.5;
        return (
          <Text key={i} style={{ fontSize: size, color: colors.warning }}>
            {filled ? '★' : half ? '⯨' : '☆'}
          </Text>
        );
      })}
    </View>
  );
}

// ─── Rating Distribution Bar ─────────────────────────────────────────────────
function RatingBar({ star, count, total }: { star: number; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={barStyles.row}>
      <Text style={barStyles.label}>{star}★</Text>
      <View style={barStyles.track}>
        <View style={[barStyles.fill, { width: `${pct}%` as any }]} />
      </View>
      <Text style={barStyles.count}>{count}</Text>
    </View>
  );
}

const barStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  label: { width: 24, fontSize: 12, color: colors.text.secondary, textAlign: 'right', marginRight: spacing.sm },
  track: { flex: 1, height: 8, backgroundColor: colors.gray[200], borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.warning, borderRadius: 4 },
  count: { width: 24, fontSize: 12, color: colors.text.secondary, textAlign: 'right', marginLeft: spacing.sm },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function AgentProfileScreen({ route, navigation }: Props) {
  const agentId = route?.params?.agentId;
  const [agent, setAgent] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [loading, setLoading] = useState(true);
  const [showAllReviews, setShowAllReviews] = useState(false);

  useEffect(() => {
    if (!agentId) { setLoading(false); return; }
    (async () => {
      try {
        const token = await storage.getItem('sessionToken');
        const [agentData, propertiesData, reviewsData] = await Promise.all([
          api.get<any>(`/users/${agentId}`, token || undefined),
          api.get<any>(`/properties?agentId=${agentId}`, token || undefined),
          api.get<any>(`/reviews/agent/${agentId}`),
        ]);
        setAgent(agentData);
        setProperties(Array.isArray(propertiesData) ? propertiesData : propertiesData?.properties || []);
        setReviews(reviewsData?.reviews || []);
        setSummary(reviewsData?.summary || { averageRating: 0, totalReviews: 0 });
      } catch (err) {
        console.error('AgentProfile load error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [agentId]);

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!agent) return <View style={styles.centered}><Text style={styles.errorText}>Agent not found</Text></View>;

  const tier = agent.verification_tier || 'None';
  const tierColor = tier === 'Gold' ? colors.trust.gold : tier === 'Silver' ? colors.trust.silver : tier === 'Bronze' ? colors.trust.bronze : colors.gray[400];
  const trustScore = computeTrustScore(tier, summary.averageRating, summary.totalReviews);
  const { label: trustLabel, color: trustColor } = trustScoreLabel(trustScore);

  // Rating distribution
  const dist = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }));

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarInitial}>{agent.name?.charAt(0)?.toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.agentName}>{agent.name}</Text>
        {tier !== 'None' && (
          <View style={[styles.tierBadge, { backgroundColor: tierColor }]}>
            <Text style={styles.tierText}>{tier} Agent</Text>
          </View>
        )}
      </View>

      {/* Trust Score */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trust Score</Text>
        <View style={styles.trustRow}>
          <View style={styles.trustScoreCircle}>
            <Text style={[styles.trustScoreNumber, { color: trustColor }]}>{trustScore}</Text>
            <Text style={styles.trustScoreMax}>/100</Text>
          </View>
          <View style={styles.trustDetails}>
            <Text style={[styles.trustLabel, { color: trustColor }]}>{trustLabel}</Text>
            <Text style={styles.trustBreakdown}>
              Tier: {tier === 'None' ? 'Unverified' : tier}
            </Text>
            <Text style={styles.trustBreakdown}>
              Rating: {summary.averageRating > 0 ? summary.averageRating.toFixed(1) + ' / 5.0' : 'No ratings yet'}
            </Text>
            <Text style={styles.trustBreakdown}>
              Reviews: {summary.totalReviews}
            </Text>
          </View>
        </View>
        <View style={styles.trustTrack}>
          <View style={[styles.trustFill, { width: `${trustScore}%` as any, backgroundColor: trustColor }]} />
        </View>
      </View>

      {/* Verification */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Verification</Text>
        <VerifyRow ok={!!agent.phone_verified} label="Phone verified" />
        <VerifyRow ok={agent.verification_status === 'Verified'} label="Identity verified (KYC)" />
        <VerifyRow ok={tier !== 'None'} label={tier !== 'None' ? `${tier} trust tier achieved` : 'Trust tier not yet earned'} />
      </View>

      {/* Ratings & Reviews */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ratings & Reviews</Text>

        {summary.totalReviews === 0 ? (
          <Text style={styles.emptyText}>No reviews yet</Text>
        ) : (
          <>
            {/* Summary row */}
            <View style={styles.ratingSummaryRow}>
              <View style={styles.ratingBig}>
                <Text style={styles.ratingBigNumber}>{summary.averageRating.toFixed(1)}</Text>
                <Stars rating={summary.averageRating} size={20} />
                <Text style={styles.ratingBigCount}>{summary.totalReviews} review{summary.totalReviews !== 1 ? 's' : ''}</Text>
              </View>
              <View style={styles.ratingBars}>
                {dist.map(d => (
                  <RatingBar key={d.star} star={d.star} count={d.count} total={summary.totalReviews} />
                ))}
              </View>
            </View>

            {/* Individual reviews */}
            <View style={styles.reviewsDivider} />
            {visibleReviews.map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewTop}>
                  <Stars rating={review.rating} size={14} />
                  <Text style={styles.reviewDate}>
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                  </Text>
                </View>
                <Text style={styles.reviewerName}>{review.reviewerName}</Text>
                {review.comment ? <Text style={styles.reviewComment}>{review.comment}</Text> : null}
              </View>
            ))}

            {reviews.length > 3 && (
              <TouchableOpacity style={styles.showMoreBtn} onPress={() => setShowAllReviews(v => !v)}>
                <Text style={styles.showMoreText}>
                  {showAllReviews ? 'Show less' : `Show all ${reviews.length} reviews`}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* Listings */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Listings ({properties.length})</Text>
        {properties.length === 0 ? (
          <Text style={styles.emptyText}>No active listings</Text>
        ) : (
          properties.map((p: any) => (
            <TouchableOpacity
              key={p.id}
              style={styles.propertyRow}
              onPress={() => navigation.navigate('PropertyDetails', { propertyId: p.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.propertyTitle} numberOfLines={1}>{p.title}</Text>
                <Text style={styles.propertyLocation}>{p.location}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.propertyPrice}>₦{parseFloat(p.price).toLocaleString()}</Text>
                {p.verified_status === 'Verified' && (
                  <Text style={styles.verifiedTag}>✓ Verified</Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={{ height: spacing.xxxl }} />
    </ScrollView>
  );
}

function VerifyRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={styles.verifyRow}>
      <Text style={[styles.verifyIcon, { color: ok ? colors.success : colors.gray[400] }]}>
        {ok ? '✓' : '○'}
      </Text>
      <Text style={[styles.verifyLabel, { color: ok ? colors.text.primary : colors.text.secondary }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: colors.error, fontSize: 16 },

  header: { backgroundColor: colors.primary, alignItems: 'center', paddingTop: spacing.xxxl, paddingBottom: spacing.xxl, paddingHorizontal: spacing.xl },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.secondary, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  avatarInitial: { color: colors.primary, fontSize: 34, fontWeight: '700' },
  agentName: { fontSize: 22, fontWeight: '700', color: colors.surface, marginBottom: spacing.sm },
  tierBadge: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, borderRadius: borderRadius.xl },
  tierText: { color: colors.surface, fontSize: 13, fontWeight: '700' },

  card: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.lg },

  trustRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  trustScoreCircle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: colors.border, justifyContent: 'center', alignItems: 'center', marginRight: spacing.xl },
  trustScoreNumber: { fontSize: 24, fontWeight: '800' },
  trustScoreMax: { fontSize: 11, color: colors.text.secondary },
  trustDetails: { flex: 1 },
  trustLabel: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  trustBreakdown: { fontSize: 12, color: colors.text.secondary, marginBottom: 2 },
  trustTrack: { height: 8, backgroundColor: colors.gray[200], borderRadius: 4, overflow: 'hidden' },
  trustFill: { height: '100%', borderRadius: 4 },

  verifyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  verifyIcon: { fontSize: 16, fontWeight: '700', marginRight: spacing.md, width: 20 },
  verifyLabel: { fontSize: 14 },

  ratingSummaryRow: { flexDirection: 'row', gap: spacing.xl, marginBottom: spacing.lg },
  ratingBig: { alignItems: 'center', justifyContent: 'center', minWidth: 70 },
  ratingBigNumber: { fontSize: 40, fontWeight: '800', color: colors.text.primary, lineHeight: 44 },
  ratingBigCount: { fontSize: 11, color: colors.text.secondary, marginTop: 4 },
  ratingBars: { flex: 1, justifyContent: 'center' },

  reviewsDivider: { height: 1, backgroundColor: colors.border, marginBottom: spacing.lg },
  reviewCard: { marginBottom: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  reviewDate: { fontSize: 11, color: colors.text.secondary },
  reviewerName: { fontSize: 13, fontWeight: '600', color: colors.text.primary, marginBottom: 4 },
  reviewComment: { fontSize: 14, color: colors.text.secondary, lineHeight: 20 },

  showMoreBtn: { paddingVertical: spacing.md, alignItems: 'center' },
  showMoreText: { fontSize: 14, color: colors.primary, fontWeight: '600' },

  propertyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  propertyTitle: { fontSize: 14, fontWeight: '600', color: colors.text.primary },
  propertyLocation: { fontSize: 12, color: colors.text.secondary, marginTop: 2 },
  propertyPrice: { fontSize: 13, fontWeight: '700', color: colors.accent },
  verifiedTag: { fontSize: 11, color: colors.success, fontWeight: '600', marginTop: 2 },

  emptyText: { fontSize: 14, color: colors.text.secondary, fontStyle: 'italic', textAlign: 'center', paddingVertical: spacing.lg },
});
