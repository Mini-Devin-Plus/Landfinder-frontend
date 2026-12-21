import React, { useState, useCallback, Platform } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import PropertyCard from '../components/PropertyCard';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

export default function SavedScreen({ navigation }: { navigation: any }) {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unsaving, setUnsaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) { setLoading(false); return; }
      const data = await api.get<any>('/properties/saved', token);
      setProperties(data.properties || []);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload every time tab is focused
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleUnsave = async (propertyId: string) => {
    setUnsaving(propertyId);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      await api.delete(`/properties/${propertyId}/save`, token);
      setProperties(prev => prev.filter(p => p.id !== propertyId));
    } catch (err: any) {
      console.error('Unsave failed:', err.message);
    } finally {
      setUnsaving(null);
    }
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Properties</Text>
        <Text style={styles.subtitle}>
          {properties.length} {properties.length === 1 ? 'property' : 'properties'} saved
        </Text>
      </View>

      {properties.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🏠</Text>
          <Text style={styles.emptyTitle}>No saved properties</Text>
          <Text style={styles.emptyText}>
            Tap the ♡ button on any property to save it here
          </Text>
        </View>
      ) : (
        <FlatList
          data={properties}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <PropertyCard
                property={{
                  id: item.id,
                  title: item.title,
                  location: item.location,
                  price: `₦${Number(item.price).toLocaleString()}/${item.type === 'rent' ? 'year' : 'total'}`,
                  image: (item.images && item.images[0]) || 'https://via.placeholder.com/300x200',
                  verified: item.verified_status === 'Verified',
                  agentTrustLevel: item.users?.verification_tier || 'None',
                }}
                onPress={() => navigation.navigate('PropertyDetails', { propertyId: item.id })}
              />
              <TouchableOpacity
                style={styles.unsaveBtn}
                onPress={() => handleUnsave(item.id)}
                disabled={unsaving === item.id}
              >
                {unsaving === item.id
                  ? <ActivityIndicator size="small" color={colors.error} />
                  : <Text style={styles.unsaveBtnText}>♥ Unsave</Text>
                }
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingTop: 56, paddingBottom: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 26, fontWeight: '700', color: colors.text.primary, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.text.secondary },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxxl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  emptyText: { fontSize: 14, color: colors.text.secondary, textAlign: 'center', lineHeight: 20 },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl },
  cardWrapper: { position: 'relative' },
  unsaveBtn: { position: 'absolute', top: spacing.md, right: spacing.md, backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.xl, borderWidth: 1, borderColor: colors.error, flexDirection: 'row', alignItems: 'center' },
  unsaveBtnText: { color: colors.error, fontSize: 13, fontWeight: '600' },
});
