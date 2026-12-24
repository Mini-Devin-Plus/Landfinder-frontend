import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Image, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { colors, spacing, borderRadius } from '../theme/colors';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = {
  navigation: any;
};

export default function CreatePropertyScreen({ navigation }: Props) {
  const { user: currentUser } = useUser();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    price: '',
    type: 'rent' as 'rent' | 'sale',
    location: '',
    size: '',
    bedrooms: '',
    bathrooms: '',
    description: ''
  });

  useEffect(() => {
    checkSubscriptionStatus();
  }, []);

  const checkSubscriptionStatus = async () => {
    setHasActiveSubscription(true);
    setCheckingSubscription(false);
  };

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow photo access to upload images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    });
    if (!result.canceled) {
      setImages(prev => [...prev, ...result.assets.map(a => a.uri)].slice(0, 5));
    }
  };

  const uploadImages = async (token: string): Promise<string[]> => {
    const urls: string[] = [];
    for (const uri of images) {
      const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const { url, publicUrl } = await api.post('/upload/presign', { contentType }, token) as any;
      await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: await (await fetch(uri)).blob(),
      });
      urls.push(publicUrl);
    }
    return urls;
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      Alert.alert('Error', 'Please log in to create a property listing');
      return;
    }
    if (!formData.title || !formData.price || !formData.location) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const token = await storage.getItem('sessionToken') || undefined;
      const imageUrls = images.length > 0 ? await uploadImages(token!) : [];
      const result = await api.post<any>('/properties', {
        title: formData.title,
        price: formData.price,
        type: formData.type,
        location: formData.location,
        size: formData.size || '0 sqm',
        bedrooms: formData.bedrooms || '0',
        bathrooms: formData.bathrooms || '0',
        description: formData.description,
        images: imageUrls,
      }, token);

      // Check if seller has bank account — prompt if not
      const bankData = await api.get<any>('/bank-accounts/me', token || undefined).catch(() => ({ account: null }));
      if (!bankData.account) {
        Alert.alert(
          'Add Bank Account',
          'Your listing was created! To receive deal payouts, please add your bank account details.',
          [
            { text: 'Later', onPress: () => navigation.goBack() },
            { text: 'Add Now', onPress: () => navigation.navigate('BankAccount') },
          ]
        );
      } else {
        Alert.alert('Success', 'Property listing submitted for review!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create property');
    } finally {
      setLoading(false);
    }
  };

  // KYC gate — agents must be verified before listing
  if (currentUser && ['Agent', 'Seller', 'Landlord'].includes(currentUser.role) && (currentUser as any).verificationTier === 'None') {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Identity Verification Required</Text>
        <Text style={styles.errorText}>
          You need to verify your identity before listing properties on Landfinder. This protects buyers and builds trust.
        </Text>
        <TouchableOpacity
          style={styles.subscribeButton}
          onPress={() => navigation.navigate('KYCConsent')}
        >
          <Text style={styles.subscribeButtonText}>Verify My Identity</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Check permissions and subscription
  if (!currentUser || !RoleCapabilities.canListProperty(currentUser.role)) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Access Denied</Text>
        <Text style={styles.errorText}>
          {currentUser 
            ? RoleCapabilities.getUnauthorizedMessage(currentUser.role, 'list_property')
            : 'Please log in to access this feature'
          }
        </Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (checkingSubscription) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.loadingText}>Checking subscription status...</Text>
      </View>
    );
  }

  if (RoleCapabilities.requiresActiveSubscription(currentUser.role) && !hasActiveSubscription) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Subscription Required</Text>
        <Text style={styles.errorText}>
          You need an active subscription to list properties on Landfinder.
        </Text>
        <TouchableOpacity 
          style={styles.subscribeButton} 
          onPress={() => navigation.navigate('Subscription')}
        >
          <Text style={styles.subscribeButtonText}>View Subscription Plans</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Create Property Listing</Text>
        <Text style={styles.subtitle}>Add your property to Landfinder</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Property Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 3 Bedroom Apartment"
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
            editable={!loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Price (₦) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 2500000"
            value={formData.price}
            onChangeText={(text) => setFormData(prev => ({ ...prev, price: text }))}
            keyboardType="numeric"
            editable={!loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Property Type</Text>
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeOption, formData.type === 'rent' && styles.typeOptionSelected]}
              onPress={() => setFormData(prev => ({ ...prev, type: 'rent' }))}
              disabled={loading}
            >
              <Text style={[styles.typeText, formData.type === 'rent' && styles.typeTextSelected]}>
                For Rent
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeOption, formData.type === 'sale' && styles.typeOptionSelected]}
              onPress={() => setFormData(prev => ({ ...prev, type: 'sale' }))}
              disabled={loading}
            >
              <Text style={[styles.typeText, formData.type === 'sale' && styles.typeTextSelected]}>
                For Sale
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Location *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Victoria Island, Lagos"
            value={formData.location}
            onChangeText={(text) => setFormData(prev => ({ ...prev, location: text }))}
            editable={!loading}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Bedrooms</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              value={formData.bedrooms}
              onChangeText={(text) => setFormData(prev => ({ ...prev, bedrooms: text }))}
              keyboardType="numeric"
              editable={!loading}
            />
          </View>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Bathrooms</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              value={formData.bathrooms}
              onChangeText={(text) => setFormData(prev => ({ ...prev, bathrooms: text }))}
              keyboardType="numeric"
              editable={!loading}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Size</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 120 sqm"
            value={formData.size}
            onChangeText={(text) => setFormData(prev => ({ ...prev, size: text }))}
            editable={!loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Photos (up to 5)</Text>
          <TouchableOpacity style={styles.imagePicker} onPress={pickImages} disabled={loading}>
            <Text style={styles.imagePickerText}>📷 {images.length > 0 ? `${images.length} photo(s) selected` : 'Add Photos'}</Text>
          </TouchableOpacity>
          {images.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
              {images.map((uri, i) => (
                <View key={i} style={styles.imageThumbWrap}>
                  <Image source={{ uri }} style={styles.imageThumb} />
                  <TouchableOpacity style={styles.removeImg} onPress={() => setImages(prev => prev.filter((_, j) => j !== i))}>
                    <Text style={styles.removeImgText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your property..."
            value={formData.description}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            multiline
            numberOfLines={4}
            editable={!loading}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Creating Listing...' : 'Create Listing'}
          </Text>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.error,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
  },
  backButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  subscribeButton: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  subscribeButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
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
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  form: {
    padding: spacing.xl,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 16,
    backgroundColor: colors.surface,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  typeOption: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  typeOptionSelected: {
    borderColor: colors.success,
    backgroundColor: colors.success + '15',
  },
  typeText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  typeTextSelected: {
    color: colors.success,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfWidth: {
    flex: 1,
  },
  submitButton: {
    backgroundColor: colors.success,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitButtonDisabled: {
    backgroundColor: colors.gray[400],
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  imagePicker: {
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    borderStyle: 'dashed',
    paddingVertical: spacing.lg,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  imagePickerText: {
    fontSize: 15,
    color: colors.text.secondary,
  },
  imageRow: {
    marginTop: spacing.sm,
  },
  imageThumbWrap: {
    marginRight: spacing.sm,
    position: 'relative',
  },
  imageThumb: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.sm,
  },
  removeImg: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: colors.error,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImgText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '700',
  },
});
