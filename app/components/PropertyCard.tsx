import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing } from '../theme/colors';

const PLACEHOLDER = 'https://via.placeholder.com/400x200/E5E7EB/9CA3AF?text=No+Photo';

interface CardProperty {
  id: string;
  title: string;
  location: string;
  price: string;
  images?: string[];
  image?: string;
  verified: boolean;
  agentTrustLevel: string;
}

interface Props {
  property: CardProperty;
  onPress?: () => void;
}

const TRUST_COLORS: Record<string, string> = {
  Gold: colors.trust.gold,
  Silver: colors.trust.silver,
  Bronze: colors.trust.bronze,
};

export default function PropertyCard({ property, onPress }: Props) {
  const thumbnail = (property.images && property.images[0]) || property.image || PLACEHOLDER;
  const trustColor = TRUST_COLORS[property.agentTrustLevel] || colors.gray[500];
  const hasMultiple = (property.images?.length ?? 0) > 1;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.92}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: thumbnail }} style={styles.image} />
        {property.verified && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Verified</Text>
          </View>
        )}
        {hasMultiple && (
          <View style={styles.photoCount}>
            <Text style={styles.photoCountText}>📷 {property.images!.length}</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{property.title}</Text>
        <Text style={styles.location} numberOfLines={1}>{property.location}</Text>
        <Text style={styles.price}>{property.price}</Text>

        <View style={styles.footer}>
          {property.agentTrustLevel && property.agentTrustLevel !== 'None' && (
            <View style={[styles.trustBadge, { backgroundColor: trustColor }]}>
              <Text style={styles.trustText}>{property.agentTrustLevel} Agent</Text>
            </View>
          )}
          <TouchableOpacity style={styles.viewButton} onPress={onPress}>
            <Text style={styles.viewButtonText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    backgroundColor: colors.gray[100],
  },
  verifiedBadge: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  verifiedText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
  photoCount: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  photoCountText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    padding: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  location: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  viewButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginLeft: 'auto',
  },
  viewButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
});