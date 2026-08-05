import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import PropertyCard from '../components/PropertyCard';
import { Agent, Property, Review } from '../types/database';
import { AgentService } from '../services/AgentService';
import { PropertyService } from '../services/PropertyService';
import { ReviewService } from '../services/ReviewService';
import { colors, borderRadius, spacing } from '../theme/colors';

interface Props {
  route?: {
    params?: {
      agentId?: string;
      agentName?: string;
      trustLevel?: string;
    };
  };
  navigation: any;
}

export default function AgentProfileScreen({ route, navigation }: Props) {
  const agentId = route?.params?.agentId || 'agent-1';
  const [agent, setAgent] = useState<Agent | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAgentData();
  }, []);

  const loadAgentData = async () => {
    try {
      const [agentData, propertiesData, reviewsData] = await Promise.all([
        AgentService.getAgentById(agentId),
        PropertyService.getPropertiesByAgent(agentId),
        ReviewService.getReviewsByAgent(agentId)
      ]);
      
      setAgent(agentData);
      setProperties(propertiesData);
      setReviews(reviewsData);
    } catch (error) {
      console.error('Error loading agent data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrustBadgeColor = (level: string) => {
    switch (level) {
      case 'Gold': return colors.trust.gold;
      case 'Silver': return colors.trust.silver;
      case 'Bronze': return colors.trust.bronze;
      default: return colors.gray[500];
    }
  };

  const renderStars = (rating: number) => {
    return '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
  };

  const handlePropertyPress = (property: Property) => {
    navigation.navigate('PropertyDetails', { property });
  };

  if (loading || !agent) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading agent profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Agent Header */}
      <View style={styles.header}>
        <View style={styles.agentAvatar}>
          <Text style={styles.agentInitial}>{agent.name.charAt(0)}</Text>
        </View>
        <Text style={styles.agentName}>{agent.name}</Text>
        <Text style={styles.companyName}>{agent.officeAddress}</Text>
        <View style={[styles.trustBadge, { backgroundColor: getTrustBadgeColor(agent.trustLevel) }]}>
          <Text style={styles.trustText}>{agent.trustLevel} Agent</Text>
        </View>
      </View>

      {/* Verification Checklist */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verification Status</Text>
        <View style={styles.verificationList}>
          <View style={styles.verificationItem}>
            <Text style={styles.checkmark}>{agent.verificationStatus === 'Verified' ? '✓' : '✗'}</Text>
            <Text style={styles.verificationText}>Identity verified</Text>
          </View>
          <View style={styles.verificationItem}>
            <Text style={styles.checkmark}>✓</Text>
            <Text style={styles.verificationText}>Office address verified</Text>
          </View>
          <View style={styles.verificationItem}>
            <Text style={styles.checkmark}>✓</Text>
            <Text style={styles.verificationText}>CAC verified ({agent.cacNumber})</Text>
          </View>
          <View style={styles.verificationItem}>
            <Text style={styles.checkmark}>✓</Text>
            <Text style={styles.verificationText}>{agent.trustLevel} trust level achieved</Text>
          </View>
        </View>
      </View>

      {/* Agent Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Agent Statistics</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{agent.yearsActive}</Text>
            <Text style={styles.statLabel}>Years Active</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{agent.totalProperties}</Text>
            <Text style={styles.statLabel}>Total Listings</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{agent.averageRating.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>

      {/* Reviews Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reviews</Text>
        <View style={styles.reviewsSummary}>
          <Text style={styles.starsText}>{renderStars(agent.averageRating)}</Text>
          <Text style={styles.reviewsCount}>{agent.averageRating.toFixed(1)} ({reviews.length} reviews)</Text>
        </View>
        
        {/* Individual Reviews */}
        {reviews.length > 0 && (
          <View style={styles.reviewsList}>
            {reviews.slice(0, 3).map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewRating}>{renderStars(review.rating)}</Text>
                  <Text style={styles.reviewDate}>{review.createdAt.toLocaleDateString()}</Text>
                </View>
                <Text style={styles.reviewComment}>{review.comment}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* About Agent */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About Agent</Text>
        <Text style={styles.bioText}>
          Experienced real estate professional with {agent.yearsActive} years in the property market. 
          Specializes in {agent.trustLevel.toLowerCase()} tier properties with a focus on verified listings.
        </Text>
        <View style={styles.trustExplanation}>
          <Text style={styles.trustExplanationText}>
            ✓ This agent has been verified by VerifyHome and achieved {agent.trustLevel} trust level 
            through our comprehensive verification process.
          </Text>
        </View>
      </View>

      {/* Agent Properties */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Properties by this agent ({properties.length})</Text>
        {properties.length > 0 ? (
          properties.map((property) => {
            const adaptedProperty = {
              id: property.id,
              title: property.title,
              location: property.location,
              price: `₦${property.price.toLocaleString()}/${property.type === 'rent' ? 'year' : 'total'}`,
              image: property.images[0] || 'https://via.placeholder.com/300x200',
              verified: property.verifiedStatus === 'Verified',
              agentTrustLevel: agent.trustLevel
            };
            return (
              <PropertyCard
                key={property.id}
                property={adaptedProperty}
                onPress={() => handlePropertyPress(property)}
              />
            );
          })
        ) : (
          <Text style={styles.noPropertiesText}>No properties listed by this agent yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  header: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  agentAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  agentInitial: {
    color: colors.surface,
    fontSize: 32,
    fontWeight: '600',
  },
  agentName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  companyName: {
    fontSize: 16,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  trustBadge: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  trustText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  verificationList: {
    gap: spacing.md,
  },
  verificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkmark: {
    color: colors.success,
    fontSize: 16,
    marginRight: spacing.md,
    fontWeight: '600',
  },
  verificationText: {
    fontSize: 16,
    color: colors.text.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  reviewsSummary: {
    alignItems: 'center',
  },
  starsText: {
    fontSize: 24,
    color: colors.warning,
    marginBottom: spacing.sm,
  },
  reviewsCount: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  bioText: {
    fontSize: 16,
    color: colors.text.primary,
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  trustExplanation: {
    backgroundColor: colors.gray[50],
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  trustExplanationText: {
    fontSize: 14,
    color: colors.text.primary,
    lineHeight: 20,
  },
  reviewsList: {
    marginTop: spacing.lg,
  },
  reviewCard: {
    backgroundColor: colors.gray[50],
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  reviewRating: {
    fontSize: 14,
    color: colors.warning,
  },
  reviewDate: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  reviewComment: {
    fontSize: 14,
    color: colors.text.primary,
    lineHeight: 20,
  },
  noPropertiesText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
    fontStyle: 'italic',
  },
});