import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import PropertyCard from '../components/PropertyCard';
import { Property } from '@shared/types/database';
import { PropertyService } from '@shared/services/MockServices';
import { colors, spacing } from '../theme/colors';

interface Props {
  navigation: any;
}

export default function SavedScreen({ navigation }: Props) {
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock saved property IDs - in real app, this would come from user preferences
  const mockSavedPropertyIds = ['prop-1', 'prop-3', 'prop-5'];

  useEffect(() => {
    loadSavedProperties();
  }, []);

  const loadSavedProperties = async () => {
    try {
      const allProperties = await PropertyService.getProperties();
      const saved = allProperties.filter(property => 
        mockSavedPropertyIds.includes(property.id)
      );
      setSavedProperties(saved);
    } catch (error) {
      console.error('Error loading saved properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePropertyPress = (property: Property) => {
    navigation.navigate('PropertyDetails', { property });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading saved properties...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Properties</Text>
        <Text style={styles.subtitle}>
          {savedProperties.length} {savedProperties.length === 1 ? 'property' : 'properties'} saved
        </Text>
      </View>

      <View style={styles.propertiesSection}>
        {savedProperties.length > 0 ? (
          savedProperties.map((property) => {
            const adaptedProperty = {
              id: property.id,
              title: property.title,
              location: property.location,
              price: `₦${property.price.toLocaleString()}/${property.type === 'rent' ? 'year' : 'total'}`,
              image: property.images[0] || 'https://via.placeholder.com/300x200',
              verified: property.verifiedStatus === 'Verified',
              agentTrustLevel: 'Gold' // Mock trust level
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
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💾</Text>
            <Text style={styles.emptyTitle}>No saved properties</Text>
            <Text style={styles.emptyText}>
              Properties you save will appear here for easy access
            </Text>
          </View>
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
    paddingHorizontal: spacing.xl,
    paddingTop: 60,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  propertiesSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.xl,
  },
});