import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform } from 'react-native';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { colors, borderRadius, spacing } from '../theme/colors';
import { createOrGetRoom } from '../services/chatService';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface Props {
  route: {
    params: {
      propertyId: string;
    };
  };
  navigation: any;
}

export default function PropertyDetailsScreen({ route, navigation }: Props) {
  const { propertyId } = route.params;
  const { user } = useUser();
  const [property, setProperty] = useState<any | null>(null);
  const [agent, setAgent] = useState<any | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);

  const handleMessageAgent = async () => {
    if (!agent || !user) return;
    setStartingChat(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const { roomId } = await createOrGetRoom(token, agent.id, property?.id);
      navigation.navigate('ChatRoom', {
        chatRoomId: roomId,
        chatType: 'direct',
        roomTitle: `${agent.name} — ${property?.title}`,
        propertyId: property?.id,
      });
    } catch (err: any) {
      console.error('[CHAT] Failed to start chat:', err.message);
    } finally {
      setStartingChat(false);
    }
  };

  useEffect(() => {
    loadPropertyDetails();
  }, []);

  const loadPropertyDetails = async () => {
    try {
      const data = await api.get<any>(`/properties/${propertyId}`);
      setProperty(data);
      if (data.users) setAgent(data.users);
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

  const isOwner = user && property && user.id === property.agent_id;
  const isVerified = property?.verified_status === 'Verified';
  const isFullyVerified = isVerified && property?.property_verified_type === 'full';

  if (loading || !property) {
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
        <Image source={{ uri: (property.images && property.images[0]) || 'https://via.placeholder.com/300x200' }} style={styles.mainImage} />
        {isFullyVerified && (
          <View style={[styles.verifiedBadge, { backgroundColor: colors.secondary }]}>
            <Text style={styles.verifiedText}>🏠 Fully Verified</Text>
          </View>
        )}
        {isVerified && !isFullyVerified && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Digitally Verified</Text>
          </View>
        )}
        <View style={styles.imageIndicator}>
          <Text style={styles.imageCount}>1 / {(property.images || []).length}</Text>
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
            <Text style={styles.infoValue}>{property.bedrooms ?? '—'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Bathrooms</Text>
            <Text style={styles.infoValue}>{property.bathrooms ?? '—'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Size</Text>
            <Text style={styles.infoValue}>{property.size ?? '—'}</Text>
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
          onPress={() => agent && navigation.navigate('AgentProfile', { 
            agentId: agent.id,
            agentName: agent.name, 
            trustLevel: 'Bronze'
          })}
        >
          <View style={styles.agentInfo}>
            <View style={styles.agentAvatar}>
              <Text style={styles.agentInitial}>{agent ? agent.name.charAt(0) : '?'}</Text>
            </View>
            <View style={styles.agentDetails}>
              <Text style={styles.agentName}>{agent ? agent.name : 'Agent'}</Text>
              <Text style={styles.agentCompany}>{agent ? agent.role : ''}</Text>
              <View style={styles.agentBadges}>
                <View style={[styles.trustBadge, { backgroundColor: getTrustBadgeColor('Bronze') }]}>
                  <Text style={styles.trustText}>Bronze Agent</Text>
                </View>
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

      {/* Property Verification Section */}
      <View style={styles.verificationSection}>
        <Text style={styles.sectionTitle}>Property Verification</Text>

        {isVerified && (
          <View style={styles.verifiedInfoBox}>
            <Text style={styles.verifiedInfoTitle}>
              {isFullyVerified ? '🏠 Fully Verified Property' : '✓ Digitally Verified Property'}
            </Text>
            <Text style={styles.verifiedInfoDate}>
              Verified on {new Date(property.property_verified_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
            <Text style={styles.verifiedInfoBy}>
              Verified by: {property.property_verified_by === 'agent' ? 'Listing Agent' : 'Independent Buyer'}
            </Text>
          </View>
        )}

        {/* Agent CTA — only shown to property owner */}
        {isOwner && !isVerified && (
          <View style={styles.verifyCTABox}>
            <Text style={styles.verifyCTATitle}>Verify This Property</Text>
            <Text style={styles.verifyCTADesc}>Add a verification badge to increase buyer trust and get more enquiries.</Text>
            <View style={styles.verifyCTAOptions}>
              <TouchableOpacity
                style={styles.verifyCTAButton}
                onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'agent' })}
              >
                <Text style={styles.verifyCTAButtonText}>Digital — ₦12,500</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.verifyCTAButton, styles.verifyCTAButtonFull]}
                onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'agent' })}
              >
                <Text style={styles.verifyCTAButtonText}>Full — ₦100,000</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Buyer CTA — shown to non-owners */}
        {!isOwner && user && (
          <View style={styles.verifyCTABox}>
            {isVerified && (
              <Text style={styles.verifyCTADesc}>The agent has verified this property. You can also run your own independent verification.</Text>
            )}
            {!isVerified && (
              <Text style={styles.verifyCTADesc}>This property has not been verified yet. Run your own independent verification before making a decision.</Text>
            )}
            <View style={styles.verifyCTAOptions}>
              <TouchableOpacity
                style={styles.verifyCTAButton}
                onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'buyer' })}
              >
                <Text style={styles.verifyCTAButtonText}>Digital — ₦25,000</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.verifyCTAButton, styles.verifyCTAButtonFull]}
                onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'buyer' })}
              >
                <Text style={styles.verifyCTAButtonText}>Full — ₦120,000</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Message Agent Button */}
      {!isOwner && agent && user && (
        <View style={styles.messageSection}>
          <TouchableOpacity
            style={styles.messageButton}
            onPress={handleMessageAgent}
            disabled={startingChat}
          >
            <Text style={styles.messageButtonText}>
              {startingChat ? 'Opening chat...' : `💬 Message ${agent.name}`}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionSection}>
        <TouchableOpacity 
          style={styles.rentButton}
        onPress={() => navigation.navigate('DealSelection', {
            propertyId: property.id,
            propertyTitle: property.title,
            propertyPrice: parseFloat(property.price),
            sellerId: property.agent_id,
          })}
        >
          <Text style={styles.rentButtonText}>Rent Now</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.buyButton}
        onPress={() => navigation.navigate('DealSelection', {
            propertyId: property.id,
            propertyTitle: property.title,
            propertyPrice: parseFloat(property.price),
            sellerId: property.agent_id,
          })}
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
  messageSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  messageButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  messageButtonText: {
    color: colors.surface,
    fontSize: 16,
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
  verificationSection: {
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    padding: spacing.xl,
  },
  verifiedInfoBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  verifiedInfoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: spacing.xs,
  },
  verifiedInfoDate: {
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  verifiedInfoBy: {
    fontSize: 13,
    color: colors.text.secondary,
  },
  verifyCTABox: {
    backgroundColor: colors.gray[50],
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  verifyCTATitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  verifyCTADesc: {
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  verifyCTAOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  verifyCTAButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  verifyCTAButtonFull: {
    backgroundColor: colors.secondary,
  },
  verifyCTAButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
});