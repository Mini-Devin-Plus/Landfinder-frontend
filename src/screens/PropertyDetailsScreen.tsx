import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Property, Agent, Review } from '../types/database';
import { PropertyService } from '../services/PropertyService';
import { AgentService } from '../services/AgentService';
import { ReviewService } from '../services/ReviewService';
import { colors, borderRadius, spacing } from '../theme/colors';

interface Props {
  route: {
    params: {
      property: Property;
    };
  };
  navigation: any;
}

export default function PropertyDetailsScreen({ route, navigation }: Props) {
  const { property: routeProperty } = route.params;
  const [property, setProperty] = useState<Property | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPropertyDetails();
  }, []);

  const loadPropertyDetails = async () => {
    try {
      const propertyData = await PropertyService.getPropertyById(routeProperty.id);
      if (propertyData) {
        setProperty(propertyData);
        
        const [agentData, reviewsData] = await Promise.all([
          AgentService.getAgentById(propertyData.agentId),
          ReviewService.getReviewsByAgent(propertyData.agentId)
        ]);
        
        setAgent(agentData);
        setReviews(reviewsData);
      }
    } catch (error) {
      console.error('Error loading property details:', error);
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

  if (loading || !property || !agent) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading property details...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Image Carousel Placeholder */}
      <View style={styles.imageCarousel}>
        <Image source={{ uri: property.images[0] || 'https://via.placeholder.com/300x200' }} style={styles.mainImage} />
        {property.verifiedStatus === 'Verified' && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Verified Property</Text>
          </View>
        )}
        <View style={styles.imageIndicator}>
          <Text style={styles.imageCount}>1 / {property.images.length}</Text>
        </View>
      </View>

      {/* Property Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{property.title}</Text>
        <Text style={styles.price}>₦{property.price.toLocaleString()}</Text>
        <Text style={styles.location}>{property.location}</Text>
      </View>

      {/* Property Information */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Property Information</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Type</Text>
            <Text style={styles.infoValue}>{property.type === 'rent' ? 'For Rent' : 'For Sale'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Bedrooms</Text>
            <Text style={styles.infoValue}>{property.bedrooms}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Bathrooms</Text>
            <Text style={styles.infoValue}>{property.bathrooms}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Size</Text>
            <Text style={styles.infoValue}>{property.size}</Text>
          </View>
        </View>
        <View style={styles.addressSection}>
          <Text style={styles.infoLabel}>Full Address</Text>
          <Text style={styles.addressText}>{property.location}</Text>
        </View>
      </View>

      {/* Agent Information */}
      <View style={styles.agentSection}>
        <Text style={styles.sectionTitle}>Listed by Agent</Text>
        <TouchableOpacity 
          style={styles.agentCard}
          onPress={() => navigation.navigate('AgentProfile', { 
            agentId: agent.id,
            agentName: agent.name, 
            trustLevel: agent.trustLevel 
          })}
        >
          <View style={styles.agentInfo}>
            <View style={styles.agentAvatar}>
              <Text style={styles.agentInitial}>{agent.name.charAt(0)}</Text>
            </View>
            <View style={styles.agentDetails}>
              <Text style={styles.agentName}>{agent.name}</Text>
              <Text style={styles.agentCompany}>{agent.officeAddress}</Text>
              <View style={styles.agentBadges}>
                <View style={[styles.trustBadge, { backgroundColor: getTrustBadgeColor(agent.trustLevel) }]}>
                  <Text style={styles.trustText}>{agent.trustLevel} Agent</Text>
                </View>
                {agent.verificationStatus === 'Verified' && (
                  <View style={styles.verifiedAgentBadge}>
                    <Text style={styles.verifiedAgentText}>✓ Verified</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>
        
        {/* Reviews Section */}
        {reviews.length > 0 && (
          <View style={styles.reviewsSection}>
            <Text style={styles.reviewsTitle}>Recent Reviews ({reviews.length})</Text>
            {reviews.slice(0, 2).map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewRating}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</Text>
                  <Text style={styles.reviewDate}>{review.createdAt.toLocaleDateString()}</Text>
                </View>
                <Text style={styles.reviewComment}>{review.comment}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionSection}>
        <TouchableOpacity 
          style={styles.rentButton}
          onPress={() => navigation.navigate('RentNowInfo', { property })}
        >
          <Text style={styles.rentButtonText}>Rent Now</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.buyButton}
          onPress={() => navigation.navigate('BuyPropertyInfo', { property })}
        >
          <Text style={styles.buyButtonText}>Buy Property</Text>
        </TouchableOpacity>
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
  imageCarousel: {
    position: 'relative',
    height: 300,
  },
  mainImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.gray[100],
  },
  verifiedBadge: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  verifiedText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  imageIndicator: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  imageCount: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '500',
  },
  header: {
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  location: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  infoSection: {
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
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.lg,
  },
  infoItem: {
    width: '50%',
    marginBottom: spacing.md,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  addressSection: {
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    paddingTop: spacing.lg,
  },
  addressText: {
    fontSize: 16,
    color: colors.text.primary,
    lineHeight: 24,
  },
  agentSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  agentCard: {
    backgroundColor: colors.gray[50],
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  agentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  agentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  agentInitial: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '600',
  },
  agentDetails: {
    flex: 1,
  },
  agentName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  agentCompany: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  agentBadges: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  trustBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  trustText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  verifiedAgentBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  verifiedAgentText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  actionSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
    gap: spacing.md,
  },
  rentButton: {
    backgroundColor: colors.success,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  rentButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  buyButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  buyButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  reviewsSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  reviewsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  reviewCard: {
    backgroundColor: colors.surface,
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
});