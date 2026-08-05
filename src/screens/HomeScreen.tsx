import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PropertyCard from '../components/PropertyCard';
import VerifyHomeLogo from '../components/VerifyHomeLogo';
import { PropertyService } from '../services/PropertyService';
import { AgentService } from '../services/AgentService';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { useUser } from '../context/UserContext';
import { Property, Agent } from '../types/database';

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { currentUser } = useUser();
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
    navigation.navigate('PropertyDetails', { property });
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
        <VerifyHomeLogo size="small" variant="horizontal" />
        <Text style={styles.greeting}>Good morning</Text>
        <Text style={styles.subGreeting}>Find your perfect home</Text>
      </View>

      {/* Location Selector */}
      <TouchableOpacity style={styles.locationSelector}>
        <Text style={styles.locationText}>📍 Lagos, Nigeria</Text>
        <Text style={styles.locationArrow}>▼</Text>
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search properties, locations..."
          placeholderTextColor="#9ca3af"
        />
      </View>

      {/* Trust Indicators */}
      <View style={styles.trustSection}>
        <Text style={styles.trustTitle}>Why Choose VerifyHome?</Text>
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
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 16,
    color: '#6b7280',
  },
  locationSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  locationText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  locationArrow: {
    fontSize: 12,
    color: '#9ca3af',
  },
  searchContainer: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  searchInput: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    fontSize: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  trustSection: {
    marginHorizontal: 20,
    marginBottom: 32,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  trustTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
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
    marginBottom: 8,
  },
  trustLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  propertiesSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  propertiesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  addButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    paddingVertical: 20,
  },
});