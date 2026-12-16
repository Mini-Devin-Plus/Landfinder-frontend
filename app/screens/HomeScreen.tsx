import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PropertyCard from '../components/PropertyCard';
import LandfinderLogo from '../components/LandfinderLogo';
import { PropertyService, AgentService } from '@shared/services/MockServices';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { useUser } from '../context/UserContext';
import { Property, Agent } from '@shared/types/database';
import { colors, spacing, borderRadius } from '../theme/colors';

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { user: currentUser } = useUser();
  const [properties, setProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [propertiesData, agentsData] = await Promise.all([
        PropertyService.getProperties(),
        AgentService.getAgents()
      ]);
      setProperties(propertiesData);
      setAgents(agentsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAgentTrustLevel = (agentId: string): string => {
    const agent = agents.find(a => a.id === agentId);
    return agent?.trustLevel || 'Bronze';
  };

  const handlePropertyPress = (property: Property) => {
    navigation.navigate('PropertyDetails', { propertyId: property.id });
  };

  const handleAddProperty = () => {
    if (!currentUser) {
      Alert.alert('Error', 'Please log in to add properties');
      return;
    }

    if (!RoleCapabilities.canListProperty(currentUser.role)) {
      Alert.alert(
        'Access Denied',
        RoleCapabilities.getUnauthorizedMessage(currentUser.role, 'list_property')
      );
      return;
    }

    navigation.navigate('CreateProperty');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <LandfinderLogo size="small" variant="horizontal" />
        <Text style={styles.greeting}>Good morning</Text>
        <Text style={styles.subGreeting}>Find your perfect property</Text>
      </View>

      {/* Location Selector */}
      <TouchableOpacity style={styles.locationSelector}>
        <Text style={styles.locationText}>📍 Nigeria</Text>
        <Text style={styles.locationArrow}>▼</Text>
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search properties, locations..."
          placeholderTextColor={colors.gray[400]}
        />
      </View>

      {/* Trust Indicators */}
      <View style={styles.trustSection}>
        <Text style={styles.trustTitle}>Why Choose Landfinder?</Text>
        <View style={styles.trustIndicators}>
          <View style={styles.trustItem}>
            <Text style={styles.trustIcon}>🛡️</Text>
            <Text style={styles.trustLabel}>Agents Verified</Text>
          </View>
          <View style={styles.trustItem}>
            <Text style={styles.trustIcon}>💳</Text>
            <Text style={styles.trustLabel}>Payments Protected</Text>
          </View>
          <View style={styles.trustItem}>
            <Text style={styles.trustIcon}>✅</Text>
            <Text style={styles.trustLabel}>No Fake Listings</Text>
          </View>
        </View>
      </View>

      {/* Properties Section */}
      <View style={styles.propertiesSection}>
        <View style={styles.propertiesHeader}>
          <Text style={styles.sectionTitle}>Featured Properties</Text>
          {currentUser && RoleCapabilities.canListProperty(currentUser.role) && (
            <TouchableOpacity style={styles.addButton} onPress={handleAddProperty}>
              <Text style={styles.addButtonText}>+ Add Property</Text>
            </TouchableOpacity>
          )}
        </View>
        {loading ? (
          <Text style={styles.loadingText}>Loading properties...</Text>
        ) : properties.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏠</Text>
            <Text style={styles.emptyTitle}>No properties yet</Text>
            <Text style={styles.emptyText}>Properties will appear here once listed</Text>
          </View>
        ) : (
          properties.map((property) => {
            const adaptedProperty = {
              id: property.id,
              title: property.title,
              location: property.location,
              price: `₦${property.price.toLocaleString()}/${property.type === 'rent' ? 'year' : 'total'}`,
              image: property.images[0] || 'https://via.placeholder.com/300x200',
              verified: property.verifiedStatus === 'Verified',
              agentTrustLevel: getAgentTrustLevel(property.agentId)
            };
            return (
              <PropertyCard
                key={property.id}
                property={adaptedProperty}
                onPress={() => handlePropertyPress(property)}
              />
            );
          })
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
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: 60,
    paddingBottom: spacing.xl,
    alignItems: 'flex-start',
    backgroundColor: colors.primary,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.surface,
    marginBottom: 4,
    marginTop: spacing.md,
  },
  subGreeting: {
    fontSize: 16,
    color: colors.gray[200],
  },
  locationSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 2,
  },
  locationText: {
    fontSize: 16,
    color: colors.text.primary,
    fontWeight: '500',
  },
  locationArrow: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  searchContainer: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
  },
  searchInput: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: borderRadius.md,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text.primary,
    elevation: 2,
  },
  trustSection: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xxxl,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 2,
  },
  trustTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  trustIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  trustItem: {
    alignItems: 'center',
    flex: 1,
  },
  trustIcon: {
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  trustLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  propertiesSection: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  propertiesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
  },
  addButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  addButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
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
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
