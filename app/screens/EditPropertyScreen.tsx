import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, Image, Platform, ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../services/api';
import { colors, spacing, borderRadius } from '../theme/colors';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = { navigation: any; route: any };

export default function EditPropertyScreen({ navigation, route }: Props) {
  const { propertyId } = route.params;
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<string[]>([]);
  const [form, setForm] = useState({
    title: '', price: '', type: 'rent' as 'rent' | 'sale',
    location: '', size: '', bedrooms: '', bathrooms: '', description: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const token = await storage.getItem('sessionToken');
        const p = await api.get<any>(`/properties/${propertyId}`, token || undefined);
        setForm({
          title: p.title ?? '',
          price: p.price?.toString() ?? '',
          type: p.type ?? 'rent',
          location: p.location ?? '',
          size: p.size ?? '',
          bedrooms: p.bedrooms?.toString() ?? '',
          bathrooms: p.bathrooms?.toString() ?? '',
          description: p.description ?? '',
        });
        setExistingImages(p.images ?? []);
      } catch {
        Alert.alert('Error', 'Failed to load property');
        navigation.goBack();
      } finally {
        setFetching(false);
      }
    })();
  }, [propertyId]);

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission required', 'Please allow photo access.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    });
    if (!result.canceled) {
      setNewImages(prev => [...prev, ...result.assets.map(a => a.uri)].slice(0, 5 - existingImages.length));
    }
  };

  const uploadNewImages = async (token: string): Promise<string[]> => {
    const urls: string[] = [];
    for (const uri of newImages) {
      const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const { url, publicUrl } = await api.post('/upload/presign', { contentType }, token) as any;
      await fetch(url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: await (await fetch(uri)).blob() });
      urls.push(publicUrl);
    }
    return urls;
  };

  const handleSave = async () => {
    if (!form.title || !form.price || !form.location) {
      Alert.alert('Error', 'Title, price and location are required');
      return;
    }
    setLoading(true);
    try {
      const token = await storage.getItem('sessionToken') || undefined;
      const uploadedUrls = newImages.length > 0 ? await uploadNewImages(token!) : [];
      const images = [...existingImages, ...uploadedUrls];
      await api.patch<any>(`/properties/${propertyId}`, {
        title: form.title, price: form.price, type: form.type,
        location: form.location, size: form.size,
        bedrooms: form.bedrooms || '0', bathrooms: form.bathrooms || '0',
        description: form.description, images,
      }, token);
      Alert.alert('Saved', 'Listing updated successfully', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update listing');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.form}>
        {([
          ['Property Title *', 'title', 'default'],
          ['Price (₦) *', 'price', 'numeric'],
          ['Location *', 'location', 'default'],
          ['Size', 'size', 'default'],
        ] as [string, keyof typeof form, any][]).map(([label, key, kb]) => (
          <View key={key} style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              value={form[key]}
              onChangeText={v => setForm(p => ({ ...p, [key]: v }))}
              keyboardType={kb}
              editable={!loading}
            />
          </View>
        ))}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Property Type</Text>
          <View style={styles.typeRow}>
            {(['rent', 'sale'] as const).map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.typeBtn, form.type === t && styles.typeBtnActive]}
                onPress={() => setForm(p => ({ ...p, type: t }))}
                disabled={loading}
              >
                <Text style={[styles.typeBtnText, form.type === t && styles.typeBtnTextActive]}>
                  For {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          {(['bedrooms', 'bathrooms'] as const).map(key => (
            <View key={key} style={[styles.inputGroup, styles.half]}>
              <Text style={styles.label}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
              <TextInput
                style={styles.input}
                value={form[key]}
                onChangeText={v => setForm(p => ({ ...p, [key]: v }))}
                keyboardType="numeric"
                editable={!loading}
              />
            </View>
          ))}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={form.description}
            onChangeText={v => setForm(p => ({ ...p, description: v }))}
            multiline
            numberOfLines={4}
            editable={!loading}
          />
        </View>

        {/* Existing images */}
        {existingImages.length > 0 && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Current Photos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {existingImages.map((uri, i) => (
                <View key={i} style={styles.thumbWrap}>
                  <Image source={{ uri }} style={styles.thumb} />
                  <TouchableOpacity style={styles.removeBtn} onPress={() => setExistingImages(p => p.filter((_, j) => j !== i))}>
                    <Text style={styles.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Add new images */}
        {(existingImages.length + newImages.length) < 5 && (
          <View style={styles.inputGroup}>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImages} disabled={loading}>
              <Text style={styles.imagePickerText}>
                📷 {newImages.length > 0 ? `${newImages.length} new photo(s)` : 'Add More Photos'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveBtnText}>{loading ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  form: { padding: spacing.xl },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: 14, fontWeight: '500', color: colors.text.primary, marginBottom: spacing.sm },
  input: {
    borderWidth: 1, borderColor: colors.gray[300], borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    fontSize: 16, backgroundColor: colors.surface,
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: spacing.md },
  typeBtn: {
    flex: 1, paddingVertical: spacing.md, alignItems: 'center',
    borderWidth: 1, borderColor: colors.gray[300], borderRadius: borderRadius.sm,
  },
  typeBtnActive: { borderColor: colors.success, backgroundColor: colors.success + '15' },
  typeBtnText: { fontSize: 14, color: colors.text.secondary },
  typeBtnTextActive: { color: colors.success, fontWeight: '500' },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  thumbWrap: { marginRight: spacing.sm, position: 'relative' },
  thumb: { width: 80, height: 80, borderRadius: borderRadius.sm },
  removeBtn: {
    position: 'absolute', top: -6, right: -6,
    backgroundColor: colors.error, borderRadius: 10,
    width: 20, height: 20, alignItems: 'center', justifyContent: 'center',
  },
  removeBtnText: { color: colors.surface, fontSize: 11, fontWeight: '700' },
  imagePicker: {
    borderWidth: 1, borderColor: colors.gray[300], borderRadius: borderRadius.sm,
    borderStyle: 'dashed', paddingVertical: spacing.lg, alignItems: 'center',
    backgroundColor: colors.surface,
  },
  imagePickerText: { fontSize: 15, color: colors.text.secondary },
  saveBtn: {
    backgroundColor: colors.primary, paddingVertical: spacing.lg,
    borderRadius: borderRadius.sm, alignItems: 'center', marginTop: spacing.lg,
  },
  saveBtnDisabled: { backgroundColor: colors.gray[400] },
  saveBtnText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
});
