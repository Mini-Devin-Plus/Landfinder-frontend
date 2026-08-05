import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useUser } from '../context/UserContext';
import { OTPService } from '@shared/services/OTPService';
import { colors, spacing, borderRadius } from '../theme/colors';

type Props = {
  navigation: any;
};

export default function LoginScreen({ navigation }: Props) {
  const { loginWithOTP, loading } = useUser();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSessionId, setOtpSessionId] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const sendOTP = async () => {
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    setSendingOtp(true);
    try {
      console.log('[LOGIN] Attempting to send OTP to:', phone.trim());
      const result = await OTPService.sendOTP(phone.trim(), 'login');
      console.log('[LOGIN] OTP Service result:', result);
      
      if (result.success && result.sessionId) {
        setOtpSessionId(result.sessionId);
        setOtpSent(true);
        Alert.alert('OTP Sent', 'Please check your phone for the verification code');
      } else {
        console.log('[LOGIN] OTP failed:', result.error);
        Alert.alert('Error', `OTP Failed: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.log('[LOGIN] Exception:', error);
      Alert.alert('Error', `Exception: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleLogin = async () => {
    console.log(`[LOGIN DEBUG] handleLogin called`);
    console.log(`[LOGIN DEBUG] otpSessionId: ${otpSessionId}`);
    console.log(`[LOGIN DEBUG] otp: ${otp}`);
    
    if (!otpSessionId || !otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP code');
      return;
    }

    try {
      console.log(`[LOGIN DEBUG] Calling loginWithOTP`);
      await loginWithOTP(otpSessionId, otp.trim());
      console.log(`[LOGIN DEBUG] loginWithOTP completed successfully`);
      // Navigation handled automatically by AppNavigator context check
    } catch (error) {
      console.log(`[LOGIN DEBUG] loginWithOTP failed:`, error);
      Alert.alert('Login Failed', error instanceof Error ? error.message : 'Invalid OTP');
    }
  };
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to your account</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your phone number (+234...)"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            editable={!loading && !sendingOtp}
          />
        </View>

        {!otpSent ? (
          <TouchableOpacity 
            style={[styles.button, (sendingOtp || !phone.trim()) && styles.buttonDisabled]}
            onPress={sendOTP}
            disabled={sendingOtp || !phone.trim()}
          >
            <Text style={styles.buttonText}>{sendingOtp ? 'Sending OTP...' : 'Send OTP'}</Text>
          </TouchableOpacity>
        ) : (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Enter OTP</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter 6-digit OTP"
                keyboardType="numeric"
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
                editable={!loading}
              />
            </View>

            <TouchableOpacity 
              style={[styles.button, (loading || !otp.trim()) && styles.buttonDisabled]}
              onPress={() => {
                console.log('[LOGIN DEBUG] Verify button pressed!');
                Alert.alert('Debug', 'Verify button was pressed');
                handleLogin();
              }}
              disabled={loading || !otp.trim()}
            >
              <Text style={styles.buttonText}>{loading ? 'Verifying...' : 'Verify & Login'}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.resendButton}
              onPress={sendOTP}
              disabled={sendingOtp}
            >
              <Text style={styles.resendText}>{sendingOtp ? 'Resending...' : 'Resend OTP'}</Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity 
          style={styles.linkButton}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.linkText}>
            <Text style={styles.linkTextPrefix}>Don't have an account? </Text>
            <Text style={styles.linkTextSignup}>Sign up</Text>
          </Text>
        </TouchableOpacity>
        <View style={styles.salesCopy}>
          <Text style={styles.salesTitle}>🚀 Join Nigeria's #1 Real Estate Platform</Text>
          <Text style={styles.salesText}>
            ✓ 10,000+ Verified Properties  ✓ Secure Escrow Payments  ✓ Trusted by 50,000+ Users
          </Text>
          <Text style={styles.salesSubtext}>
            "VerifyHome helped me find my dream home safely and quickly!" - Happy Customer
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  form: {
    flex: 1,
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
  button: {
    backgroundColor: colors.success,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonDisabled: {
    backgroundColor: colors.gray[400],
  },
  buttonText: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '700',
  },
  resendButton: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  resendText: {
    color: colors.primary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  linkButton: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  linkText: {
    fontSize: 14,
  },
  linkTextPrefix: {
    color: '#DAA520', // Golden yellow
    fontWeight: '700', // Bolder
  },
  linkTextSignup: {
    color: colors.success, // Green
    fontWeight: '700', // Bolder
  },
  salesCopy: {
    marginTop: spacing.xl,
    alignItems: 'center',
    backgroundColor: colors.gray[50],
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  salesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  salesText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.success,
    textAlign: 'center',
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  salesSubtext: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
  },
});