import React, { useState, Platform } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Props = {
  navigation: any;
  route: { params: { dealId: string; agentId: string; agentName: string } };
};

export default function SubmitReviewScreen({ navigation, route }: Props) {
  const { dealId, agentId, agentName } = route.params;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) return Alert.alert('Rating required', 'Please select a star rating.');
    setSubmitting(true);
    try {
      const token = await storage.getItem('sessionToken');
      await api.post('/reviews', { dealId, agentId, rating, comment: comment.trim() || undefined }, token || undefined);
      Alert.alert('Review submitted', 'Thank you for your feedback!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Rate your experience</Text>
      <Text style={styles.subtitle}>with {agentName}</Text>

      {/* Star Picker */}
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map(star => (
          <TouchableOpacity key={star} onPress={() => setRating(star)} style={styles.starBtn}>
            <Text style={[styles.star, star <= rating && styles.starFilled]}>★</Text>
          </TouchableOpacity>
        ))}
      </View>
      {rating > 0 && (
        <Text style={styles.ratingLabel}>
          {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
        </Text>
      )}

      {/* Comment */}
      <TextInput
        style={styles.input}
        placeholder="Share your experience (optional)"
        placeholderTextColor={colors.text.light}
        value={comment}
        onChangeText={setComment}
        multiline
        numberOfLines={4}
        maxLength={500}
      />
      <Text style={styles.charCount}>{comment.length}/500</Text>

      <TouchableOpacity
        style={[styles.submitBtn, (submitting || rating === 0) && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={submitting || rating === 0}
      >
        {submitting
          ? <ActivityIndicator color={colors.surface} />
          : <Text style={styles.submitBtnText}>Submit Review</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity style={styles.skipBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.skipBtnText}>Skip for now</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text.primary, marginTop: spacing.xl },
  subtitle: { fontSize: 16, color: colors.text.secondary, marginBottom: spacing.xxxl },
  starsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  starBtn: { padding: spacing.sm },
  star: { fontSize: 44, color: colors.border },
  starFilled: { color: colors.warning },
  ratingLabel: { fontSize: 16, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.xl },
  input: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    fontSize: 15,
    color: colors.text.primary,
    textAlignVertical: 'top',
    minHeight: 100,
    marginTop: spacing.lg,
  },
  charCount: { alignSelf: 'flex-end', fontSize: 12, color: colors.text.light, marginTop: 4, marginBottom: spacing.xl },
  submitBtn: { width: '100%', backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  submitBtnDisabled: { backgroundColor: colors.gray[400] },
  submitBtnText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  skipBtn: { marginTop: spacing.lg, paddingVertical: spacing.md },
  skipBtnText: { color: colors.text.secondary, fontSize: 14 },
});
