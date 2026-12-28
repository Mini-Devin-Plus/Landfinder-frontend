import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Alert, Modal, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PropertyCard from '../components/PropertyCard';
import LandfinderLogo from '../components/LandfinderLogo';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { colors, spacing, borderRadius } from '../theme/colors';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type FilterType = 'all' | 'sale' | 'rent';

const PRICE_PRESETS = [
  { label: 'Any price', min: '', max: '' },
  { label: '< ₦5M', min: '', max: '5000000' },
  { label: '₦5M–20M', min: '5000000', max: '20000000' },
  { label: '₦20M–100M', min: '20000000', max: '100000000' },
  { label: '> ₦100M', min: '100000000', max: '' },
];

const BEDROOM_OPTIONS = [
  { label: 'Any', value: '' },
  { label: 'Studio', value: '0' },
  { label: '1+', value: '1' },
  { label: '2+', value: '2' },
  { label: '3+', value: '3' },
  { label: '4+', value: '4' },
];

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { user: currentUser } = useUser();

  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [pricePreset, setPricePreset] = useState(0);
  const [showPriceMenu, setShowPriceMenu] = useState(false);
  const [minBedrooms, setMinBedrooms] = useState('');
  const [savedSearches, setSavedSearches] = useState<any[]>([]);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [savingSearch, setSavingSearch] = useState(false);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProperties = useCallback(async (
    search: string, type: FilterType, verified: boolean, preset: number, bedrooms: string
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (type !== 'all') params.set('type', type);
      if (verified) params.set('verified', 'true');
      const { min, max } = PRICE_PRESETS[preset];
      if (min) params.set('minPrice', min);
      if (max) params.set('maxPrice', max);
      if (bedrooms) params.set('minBedrooms', bedrooms);
      const query = params.toString();
      const data = await api.get<any[]>(`/properties${query ? '?' + query : ''}`);
      setProperties(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading properties:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties(searchText, filterType, verifiedOnly, pricePreset, minBedrooms);
  }, [filterType, verifiedOnly, pricePreset, minBedrooms]);

  useEffect(() => { loadSavedSearches(); }, [loadSavedSearches]);

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      loadProperties(text, filterType, verifiedOnly, pricePreset, minBedrooms);
    }, 400);
  };

  const loadSavedSearches = useCallback(async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const data = await api.get<any>('/saved-searches', token);
      setSavedSearches(data.searches || []);
    } catch {}
  }, []);

  const handleSaveSearch = async () => {
    if (activeFiltersCount === 0) return;
    setSavingSearch(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) { Alert.alert('Login required', 'Please log in to save searches'); return; }
      const { min, max } = PRICE_PRESETS[pricePreset];
      await api.post('/saved-searches', {
        searchText: searchText.trim() || undefined,
        type: filterType !== 'all' ? filterType : undefined,
        minPrice: min || undefined,
        maxPrice: max || undefined,
        minBedrooms: minBedrooms || undefined,
      }, token);
      await loadSavedSearches();
      Alert.alert('Saved!', "We'll notify you when new listings match this search.");
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save search');
    } finally {
      setSavingSearch(false);
    }
  };

  const handleDeleteSavedSearch = async (id: string) => {
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      await api.delete(`/saved-searches/${id}`, token);
      setSavedSearches(prev => prev.filter(s => s.id !== id));
    } catch {}
  };

  const handleAddProperty = () => {
    if (!currentUser) { Alert.alert('Error', 'Please log in to add properties'); return; }
    if (!RoleCapabilities.canListProperty(currentUser.role)) {
      Alert.alert('Access Denied', RoleCapabilities.getUnauthorizedMessage(currentUser.role, 'list_property'));
      return;
    }
    navigation.navigate('CreateProperty');
  };

  const activeFiltersCount =
    (filterType !== 'all' ? 1 : 0) + (verifiedOnly ? 1 : 0) + (pricePreset !== 0 ? 1 : 0) + (minBedrooms !== '' ? 1 : 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <LandfinderLogo size="small" variant="horizontal" />
        <Text style={styles.subtitle}>Find your perfect property</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title or location..."
            placeholderTextColor={colors.gray[400]}
            value={searchText}
            onChangeText={handleSearchChange}
            returnKeyType="search"
            onSubmitEditing={() => loadProperties(searchText, filterType, verifiedOnly, pricePreset)}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => { setSearchText(''); loadProperties('', filterType, verifiedOnly, pricePreset); }}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter chips */}
      <View style={styles.filterBar}>
        {(['all', 'sale', 'rent'] as FilterType[]).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, filterType === t && styles.chipActive]}
            onPress={() => setFilterType(t)}
          >
            <Text style={[styles.chipText, filterType === t && styles.chipTextActive]}>
              {t === 'all' ? 'All' : t === 'sale' ? 'For Sale' : 'For Rent'}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[styles.chip, verifiedOnly && styles.chipVerified]}
          onPress={() => setVerifiedOnly(v => !v)}
        >
          <Text style={[styles.chipText, verifiedOnly && styles.chipTextActive]}>✓ Verified</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, pricePreset !== 0 && styles.chipActive]}
          onPress={() => setShowPriceMenu(v => !v)}
        >
          <Text style={[styles.chipText, pricePreset !== 0 && styles.chipTextActive]}>
            {PRICE_PRESETS[pricePreset].label} ▾
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bedrooms filter row */}
      <View style={styles.bedroomBar}>
        <Text style={styles.bedroomLabel}>Beds:</Text>
        {BEDROOM_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.chip, minBedrooms === opt.value && styles.chipActive]}
            onPress={() => setMinBedrooms(opt.value)}
          >
            <Text style={[styles.chipText, minBedrooms === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Price dropdown */}
      {showPriceMenu && (
        <View style={styles.priceMenu}>
          {PRICE_PRESETS.map((p, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.priceOption, pricePreset === i && styles.priceOptionActive]}
              onPress={() => { setPricePreset(i); setShowPriceMenu(false); }}
            >
              <Text style={[styles.priceOptionText, pricePreset === i && styles.priceOptionTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Results count row */}
      <View style={styles.resultsRow}>
        <Text style={styles.resultsCount}>
          {loading ? 'Searching...' : `${properties.length} propert${properties.length === 1 ? 'y' : 'ies'}`}
          {activeFiltersCount > 0 ? ` · ${activeFiltersCount} filter${activeFiltersCount > 1 ? 's' : ''}` : ''}
        </Text>
        <View style={styles.resultsActions}>
          {currentUser && activeFiltersCount > 0 && (
            <TouchableOpacity style={styles.saveSearchBtn} onPress={handleSaveSearch} disabled={savingSearch}>
              <Text style={styles.saveSearchBtnText}>{savingSearch ? '...' : '🔔 Save'}</Text>
            </TouchableOpacity>
          )}
          {currentUser && savedSearches.length > 0 && (
            <TouchableOpacity style={styles.savedListBtn} onPress={() => { loadSavedSearches(); setShowSavedModal(true); }}>
              <Text style={styles.savedListBtnText}>📋 {savedSearches.length}</Text>
            </TouchableOpacity>
          )}
          {currentUser && RoleCapabilities.canListProperty(currentUser.role) && (
            <TouchableOpacity style={styles.addButton} onPress={handleAddProperty}>
              <Text style={styles.addButtonText}>+ Add</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Saved Searches Modal */}
      <Modal visible={showSavedModal} transparent animationType="slide" onRequestClose={() => setShowSavedModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Saved Searches</Text>
              <TouchableOpacity onPress={() => setShowSavedModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            {savedSearches.length === 0 ? (
              <Text style={styles.modalEmpty}>No saved searches yet</Text>
            ) : (
              savedSearches.map(s => (
                <View key={s.id} style={styles.savedRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.savedLabel}>{s.label}</Text>
                    {s.last_notified_at && (
                      <Text style={styles.savedMeta}>Last match: {new Date(s.last_notified_at).toLocaleDateString()}</Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteSavedSearch(s.id)} style={styles.savedDelete}>
                    <Text style={styles.savedDeleteText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
      </Modal>

      {/* List */}
      {loading ? (
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Loading properties...</Text>
        </View>
      ) : properties.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🏠</Text>
          <Text style={styles.emptyTitle}>No properties found</Text>
          <Text style={styles.emptyText}>
            {searchText || activeFiltersCount > 0
              ? 'Try adjusting your search or filters'
              : 'Properties will appear here once listed'}
          </Text>
          {activeFiltersCount > 0 && (
            <TouchableOpacity style={styles.clearFiltersBtn}
              onPress={() => { setFilterType('all'); setVerifiedOnly(false); setPricePreset(0); setSearchText(''); setMinBedrooms(''); }}
            >
              <Text style={styles.clearFiltersBtnText}>Clear all filters</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={properties}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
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
  header: { paddingHorizontal: spacing.xl, paddingTop: 56, paddingBottom: spacing.lg, backgroundColor: colors.primary },
  subtitle: { fontSize: 15, color: colors.gray[200], marginTop: spacing.sm },
  searchWrapper: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, paddingHorizontal: spacing.lg, height: 46 },
  searchIcon: { fontSize: 15, marginRight: spacing.sm },
  searchInput: { flex: 1, fontSize: 15, color: colors.text.primary },
  clearBtn: { fontSize: 14, color: colors.text.light, paddingLeft: spacing.sm },
  filterBar: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipVerified: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 13, color: colors.text.secondary, fontWeight: '500' },
  chipTextActive: { color: colors.surface, fontWeight: '600' },
  bedroomBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  bedroomLabel: { fontSize: 12, color: colors.text.secondary, fontWeight: '600', marginRight: spacing.xs },
  priceMenu: { position: 'absolute', top: 195, right: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, zIndex: 100, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 8 },
  priceOption: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  priceOptionActive: { backgroundColor: colors.primary + '15' },
  priceOptionText: { fontSize: 14, color: colors.text.primary },
  priceOptionTextActive: { color: colors.primary, fontWeight: '700' },
  resultsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  resultsCount: { fontSize: 13, color: colors.text.secondary, fontWeight: '500', flex: 1 },
  resultsActions: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  saveSearchBtn: { backgroundColor: colors.secondary + '20', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm, borderWidth: 1, borderColor: colors.secondary + '40' },
  saveSearchBtnText: { color: colors.secondary, fontSize: 12, fontWeight: '700' },
  savedListBtn: { backgroundColor: colors.primary + '15', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  savedListBtnText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  addButton: { backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  addButtonText: { color: colors.surface, fontSize: 13, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.xl, paddingBottom: 40, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary },
  modalClose: { fontSize: 18, color: colors.text.secondary, padding: spacing.sm },
  modalEmpty: { fontSize: 14, color: colors.text.secondary, textAlign: 'center', paddingVertical: spacing.xl },
  savedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  savedLabel: { fontSize: 14, fontWeight: '600', color: colors.text.primary },
  savedMeta: { fontSize: 12, color: colors.text.secondary, marginTop: 2 },
  savedDelete: { padding: spacing.sm },
  savedDeleteText: { color: colors.error, fontSize: 16, fontWeight: '700' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 15, color: colors.text.secondary },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxxl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  emptyText: { fontSize: 14, color: colors.text.secondary, textAlign: 'center', lineHeight: 20 },
  clearFiltersBtn: { marginTop: spacing.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, backgroundColor: colors.primary, borderRadius: borderRadius.md },
  clearFiltersBtnText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
});
