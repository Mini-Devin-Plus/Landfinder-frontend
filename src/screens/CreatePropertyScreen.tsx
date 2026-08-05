import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useUser } from '../context/UserContext';
import { PropertyService } from '../services/PropertyService';
import { SubscriptionService } from '../services/SubscriptionService';
import { PaymentService } from '../services/PaymentService';
import { RoleCapabilities } from '../utils/RoleCapabilities';
import { colors, spacing, borderRadius } from '../theme/colors';

type Props = {
  navigation: any;
};

export default function CreatePropertyScreen({ navigation }: Props) {
  const { currentUser } = useUser();
  const [loading, setLoading] = useState(false);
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
    if (!currentUser) {
      setCheckingSubscription(false);
      return;
    }

    if (RoleCapabilities.requiresActiveSubscription(currentUser.role)) {
      try {
        const isActive = await SubscriptionService.isSubscriptionActive(currentUser.id);
        setHasActiveSubscription(isActive);
      } catch (error) {
        console.error('Error checking subscription:', error);
        setHasActiveSubscription(false);
      }
    } else {
      setHasActiveSubscription(true); // Tenant/Buyer don't need subscription
    }
    
    setCheckingSubscription(false);
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      Alert.alert('Error', 'Please log in to create a property listing');
      return;
    }

    // Validate required fields
    if (!formData.title || !formData.price || !formData.location) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const propertyData = {
        title: formData.title,
        price: parseFloat(formData.price),
        type: formData.type,
        location: formData.location,
        size: formData.size || '0 sqm',
        bedrooms: parseInt(formData.bedrooms) || 0,
        bathrooms: parseInt(formData.bathrooms) || 0,
        description: formData.description,
        agentId: currentUser.id,
        verifiedStatus: 'Pending' as const,
        images: []
      };

      await PropertyService.createProperty(propertyData, currentUser.role, currentUser.id);
      
      Alert.alert(
        'Success', 
        'Property listing created successfully!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create property';
      
      // Check if error is about listing fee
      if (errorMessage.includes('listing fee')) {
        Alert.alert(
          'Payment Required',
          `You are about to pay ₦${PaymentService.getListingFeeAmount()} for listing this property.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Pay Now', 
              onPress: async () => {
                try {
                  const propertyId = `prop_${Date.now()}`;
                  await PropertyService.createListingFeePayment(currentUser.id, propertyId);
                  
                  Alert.alert(
                    'Mock Payment Completed',
                    'Listing fee paid successfully. You can now create your property listing.',
                    [{ text: 'OK', onPress: () => handleSubmit() }]
                  );
                } catch (paymentError) {
                  Alert.alert('Payment Intent Failed', 'Unable to process payment intent. Please try again.');
                }
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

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
          You need an active subscription to list properties on VerifyHome.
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
        <Text style={styles.subtitle}>Add your property to VerifyHome</Text>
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
});