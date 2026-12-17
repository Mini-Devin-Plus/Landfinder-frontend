import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { useUser } from '../context/UserContext';
import { colors, spacing, borderRadius } from '../theme/colors';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

type Stage = 'input' | 'processing' | 'success' | 'failed';

export default function KYCVerificationScreen({ navigation }: { navigation: any }) {
  const { user } = useUser();
  const [nin, setNin] = useState('');
  const [stage, setStage] = useState<Stage>('input');
  const [error, setError] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollCountRef = useRef(0);

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const startVerification = async () => {
    if (nin.length !== 11) {
      setError('NIN must be exactly 11 digits');
      return;
    }
    setError('');
    setStage('processing');

    try {
      const token = await storage.getItem('sessionToken');
      await api.post('/kyc/initiate-agent', { nin }, token || undefined);
      startPolling(token || undefined);
    } catch (err: any) {
      setError(err.message || 'Verification failed to start. Please try again.');
      setStage('input');
    }
  };

  const startPolling = (token?: string) => {
    pollCountRef.current = 0;
    pollRef.current = setInterval(async () => {
      pollCountRef.current += 1;
      // Stop after 20 attempts (60 seconds)
      if (pollCountRef.current > 20) {
        clearInterval(pollRef.current!);
        setStage('failed');
        setError('Verification is taking longer than expected. We will notify you when complete.');
        return;
      }
      try {
        const status = await api.get<any>('/kyc/status', token);
        if (status.tier === 'Bronze' || status.verificationStatus === 'Verified') {
          clearInterval(pollRef.current!);
          setStage('success');
        } else if (status.latestSession?.status === 'FAILED') {
          clearInterval(pollRef.current!);
          setStage('failed');
          setError('Verification failed. Please ensure your NIN is correct and try again.');
        }
      } catch {
        // Ignore poll errors — keep trying
      }
    }, 3000);
  };

  if (stage === 'success') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>🥉</Text>
        <Text style={styles.resultTitle}>Bronze Agent Verified!</Text>
        <Text style={styles.resultDesc}>
          Your identity has been verified. You now have a Bronze tier badge and can list properties on Landfinder.
        </Text>
        <TouchableOpacity style={styles.doneButton} onPress={() => navigation.navigate('HomeMain')}>
          <Text style={styles.doneButtonText}>Go to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (stage === 'failed') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>❌</Text>
        <Text style={styles.resultTitle}>Verification Failed</Text>
        <Text style={styles.resultDesc}>{error || 'Your identity could not be verified. Please check your NIN and try again.'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => { setStage('input'); setError(''); setNin(''); }}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (stage === 'processing') {
    return (
      <View style={styles.resultContainer}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: spacing.xl }} />
        <Text style={styles.resultTitle}>Verifying Your Identity</Text>
        <Text style={styles.resultDesc}>
          We are matching your NIN against NIMC records and running a liveness check. This usually takes 15–30 seconds.
        </Text>
        <Text style={styles.processingNote}>Please do not close this screen.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Enter Your NIN</Text>
        <Text style={styles.subtitle}>
          Your National Identification Number (NIN) is an 11-digit number on your NIN slip or NIMC app.
        </Text>
      </View>

      <View style={styles.inputSection}>
        <Text style={styles.label}>NIN (11 digits)</Text>
        <TextInput
          style={styles.input}
          value={nin}
          onChangeText={(t) => { setNin(t.replace(/\D/g, '').slice(0, 11)); setError(''); }}
          placeholder="e.g. 12345678901"
          keyboardType="numeric"
          maxLength={11}
          placeholderTextColor={colors.gray[400]}
        />
        <Text style={styles.charCount}>{nin.length}/11</Text>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          🔒 Your NIN is sent directly to VerifyMe Nigeria Limited for verification and is <Text style={{ fontWeight: '700' }}>never stored</Text> by Landfinder.
        </Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.verifyButton, nin.length !== 11 && styles.buttonDisabled]}
        onPress={startVerification}
        disabled={nin.length !== 11}
      >
        <Text style={styles.verifyButtonText}>Verify My Identity</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  header: { marginBottom: spacing.xxl },
  title: { fontSize: 24, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.sm },
  subtitle: { fontSize: 15, color: colors.text.secondary, lineHeight: 22 },
  inputSection: { marginBottom: spacing.lg },
  label: { fontSize: 14, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    fontSize: 20,
    letterSpacing: 4,
    color: colors.text.primary,
  },
  charCount: { fontSize: 12, color: colors.text.secondary, textAlign: 'right', marginTop: spacing.xs },
  infoBox: {
    backgroundColor: colors.gray[50],
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: { fontSize: 13, color: colors.text.secondary, lineHeight: 18 },
  error: { color: colors.error, fontSize: 14, marginBottom: spacing.md },
  verifyButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  buttonDisabled: { backgroundColor: colors.gray[300] },
  verifyButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: spacing.md },
  cancelButtonText: { color: colors.text.secondary, fontSize: 15 },
  resultContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxxl,
  },
  resultIcon: { fontSize: 64, marginBottom: spacing.xl },
  resultTitle: { fontSize: 24, fontWeight: '700', color: colors.text.primary, textAlign: 'center', marginBottom: spacing.md },
  resultDesc: { fontSize: 15, color: colors.text.secondary, textAlign: 'center', lineHeight: 22, marginBottom: spacing.xxl },
  processingNote: { fontSize: 13, color: colors.text.light, fontStyle: 'italic' },
  doneButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xxxl,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  doneButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  retryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xxxl,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  retryButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
});
