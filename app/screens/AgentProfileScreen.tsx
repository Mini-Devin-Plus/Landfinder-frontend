import React, { useState, useEffect, Platform } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, borderRadius, spacing } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props {
  route?: { params?: { agentId?: string } };
  navigation: any;
}

export default function AgentProfileScreen({ route, navigation }: Props) {
  const agentId = route?.params?.agentId;
  const [agent, setAgent] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!agentId) { setLoading(false); return; }
    loadAgentData();
  }, [agentId]);

  const loadAgentData = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      const [agentData, propertiesData, reviewsData] = await Promise.all([
        api.get<any>(`/users/${agentId}`, token || undefined),
        api.get<any>(`/properties?agentId=${agentId}`, token || undefined),
        api.get<any>(`/reviews/agent/${agentId}`),
      ]);
      setAgent(agentData);
      setProperties(propertiesData?.properties || []);
      setReviews(reviewsData?.reviews || []);
      setReviewSummary(reviewsData?.summary || { averageRating: 0, totalReviews: 0 });
    } catch (error) {
      console.error('Error loading agent data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrustBadgeColor = (tier: string) => {
    switch (tier) {
      case 'Gold': return colors.trust.gold;
      case 'Silver': return colors.trust.silver;
      case 'Bronze': return colors.trust.bronze;
      default: return colors.gray[500];
    }
  };

  const renderStars = (rating: number) =>
    '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!agent) {
    return <View style={styles.centered}><Text style={styles.errorText}>Agent not found</Text></View>;
  }

  const tier = agent.verification_tier || 'None';

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.agentAvatar}>
          <Text style={styles.agentInitial}>{agent.name?.charAt(0) || '?'}</Text>
        </View>
        <Text style={styles.agentName}>{agent.name}</Text>
        <Text style={styles.agentPhone}>{agent.phone}</Text>
        {tier !== 'None' && (
          <View style={[styles.trustBadge, { backgroundColor: getTrustBadgeColor(tier) }]}>
            <Text style={styles.trustText}>{tier} Agent</Text>
          </View>
        )}
      </View>

      {/* Verification Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verification Status</Text>
        <View style={styles.verificationItem}>
          <Text style={[styles.checkmark, { color: agent.phone_verified ? colors.success : colors.error }]}>
            {agent.phone_verified ? '✓' : '✗'}
          </Text>
          <Text style={styles.verificationText}>Phone verified</Text>
        </View>
        <View style={styles.verificationItem}>
          <Text style={[styles.checkmark, { color: agent.verification_status === 'Verified' ? colors.success : colors.error }]}>
            {agent.verification_status === 'Verified' ? '✓' : '✗'}
          </Text>
          <Text style={styles.verificationText}>Identity verified</Text>
        </View>
        {tier !== 'None' && (
          <View style={styles.verificationItem}>
            <Text style={[styles.checkmark, { color: colors.success }]}>✓</Text>
            <Text style={styles.verificationText}>{tier} trust level achieved</Text>
          </View>
        )}
      </View>

      {/* Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Statistics</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{properties.length}</Text>
            <Text style={styles.statLabel}>Listings</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{reviewSummary.averageRating.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{reviewSummary.totalReviews}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
        </View>
      </View>

      {/* Reviews */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reviews</Text>
        {reviewSummary.totalReviews > 0 ? (
          <>
            <View style={styles.reviewsSummary}>
              <Text style={styles.starsText}>{renderStars(reviewSummary.averageRating)}</Text>
              <Text style={styles.reviewsCount}>
                {reviewSummary.averageRating.toFixed(1)} ({reviewSummary.totalReviews} reviews)
              </Text>
            </View>
            {reviews.slice(0, 3).map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewRating}>{renderStars(review.rating)}</Text>
                  <Text style={styles.reviewDate}>
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                  </Text>
                </View>
                <Text style={styles.reviewerName}>{review.reviewerName}</Text>
                {review.comment ? <Text style={styles.reviewComment}>{review.comment}</Text> : null}
              </View>
            ))}
          </>
        ) : (
          <Text style={styles.noDataText}>No reviews yet</Text>
        )}
      </View>

      {/* Properties */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Properties ({properties.length})</Text>
        {properties.length > 0 ? (
          properties.map((property: any) => (
            <TouchableOpacity
              key={property.id}
              style={styles.propertyRow}
              onPress={() => navigation.navigate('PropertyDetails', { property })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.propertyTitle}>{property.title}</Text>
                <Text style={styles.propertyLocation}>{property.location}</Text>
              </View>
              <Text style={styles.propertyPrice}>₦{parseFloat(property.price).toLocaleString()}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.noDataText}>No properties listed</Text>
        )}
      </View>

      <View style={{ height: spacing.xxxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: colors.error, fontSize: 16 },
  header: { backgroundColor: colors.surface, alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  agentAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.lg },
  agentInitial: { color: colors.surface, fontSize: 32, fontWeight: '600' },
  agentName: { fontSize: 24, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.xs },
  agentPhone: { fontSize: 15, color: colors.text.secondary, marginBottom: spacing.lg },
  trustBadge: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: borderRadius.md },
  trustText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  section: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.lg },
  verificationItem: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  checkmark: { fontSize: 16, marginRight: spacing.md, fontWeight: '600' },
  verificationText: { fontSize: 15, color: colors.text.primary },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.xs },
  statLabel: { fontSize: 14, color: colors.text.secondary },
  reviewsSummary: { alignItems: 'center', marginBottom: spacing.lg },
  starsText: { fontSize: 24, color: colors.warning, marginBottom: spacing.sm },
  reviewsCount: { fontSize: 15, color: colors.text.secondary },
  reviewCard: { backgroundColor: colors.gray[50], padding: spacing.md, borderRadius: borderRadius.sm, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.gray[200] },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  reviewRating: { fontSize: 14, color: colors.warning },
  reviewDate: { fontSize: 12, color: colors.text.secondary },
  reviewerName: { fontSize: 13, fontWeight: '600', color: colors.text.primary, marginBottom: 4 },
  reviewComment: { fontSize: 14, color: colors.text.primary, lineHeight: 20 },
  propertyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  propertyTitle: { fontSize: 15, fontWeight: '600', color: colors.text.primary },
  propertyLocation: { fontSize: 13, color: colors.text.secondary, marginTop: 2 },
  propertyPrice: { fontSize: 14, fontWeight: '700', color: colors.accent },
  noDataText: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', paddingVertical: spacing.lg, fontStyle: 'italic' },
});
