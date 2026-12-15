import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { OTPService } from '@shared/services/OTPService';
import { colors, spacing, borderRadius } from '../theme/colors';

type Props = {
  navigation: any;
};

type UserRole = 'Tenant' | 'Buyer' | 'Agent' | 'Seller' | 'Landlord';

export default function SignupScreen({ navigation }: Props) {
  const { signupWithOTP, loading } = useUser();
  const [selectedRole, setSelectedRole] = useState<UserRole>('Tenant');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [otp, setOtp] = useState('');
  const [otpSessionId, setOtpSessionId] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const roles: { role: UserRole; icon: keyof typeof Ionicons.glyphMap; color: string; description: string }[] = [
    { role: 'Tenant', icon: 'home-outline', color: '#FF6B6B', description: 'Looking to rent' },
    { role: 'Buyer', icon: 'card-outline', color: '#4ECDC4', description: 'Looking to buy' },
    { role: 'Agent', icon: 'business-outline', color: '#45B7D1', description: 'Real estate agent' },
    { role: 'Seller', icon: 'storefront-outline', color: '#96CEB4', description: 'Selling property' },
    { role: 'Landlord', icon: 'key-outline', color: '#FFEAA7', description: 'Renting out property' }
  ];

  const sendOTP = async () => {
    if (!formData.name || !formData.email || !formData.phone) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setSendingOtp(true);
    try {
      console.log('[SIGNUP] Attempting to send OTP to:', formData.phone.trim());
      const result = await OTPService.sendOTP(formData.phone.trim(), 'signup');
      console.log('[SIGNUP] OTP Service result:', result);
      
      if (result.success && result.sessionId) {
        setOtpSessionId(result.sessionId);
        setOtpSent(true);
        Alert.alert('OTP Sent', 'Please check your phone for the verification code');
      } else {
        console.log('[SIGNUP] OTP failed:', result.error);
        Alert.alert('Error', `OTP Failed: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.log('[SIGNUP] Exception:', error);
      Alert.alert('Error', `Exception: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSignup = async () => {
    if (!otpSessionId || !otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP code');
      return;
    }

    console.log(`[SIGNUP DEBUG] Starting signup with sessionId: ${otpSessionId}, otp: ${otp.trim()}`);
    console.log(`[SIGNUP DEBUG] User data:`, {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      role: selectedRole
    });

    try {
      await signupWithOTP({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: selectedRole,
        verificationStatus: 'Pending'
      }, otpSessionId, otp.trim());
      console.log(`[SIGNUP DEBUG] Signup successful`);
      // Navigation handled automatically by AppNavigator context check
    } catch (error) {
      console.log(`[SIGNUP DEBUG] Signup failed:`, error);
      Alert.alert('Signup Failed', error instanceof Error ? error.message : 'Failed to create account');
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join Landfinder today</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            value={formData.name}
            onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
            editable={!loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={formData.email}
            onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
            editable={!loading}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your phone number (+234...)"
            keyboardType="phone-pad"
            value={formData.phone}
            onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
            editable={!loading && !sendingOtp}
          />
        </View>

        {!otpSent ? (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>I am a</Text>
              <View style={styles.roleContainer}>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.roleScrollContainer}
                  decelerationRate="fast"
                  snapToInterval={180}
                  snapToAlignment="start"
                >
                  {roles.map((roleData, index) => (
                    <TouchableOpacity
                      key={roleData.role}
                      style={[
                        styles.roleCard,
                        selectedRole === roleData.role && styles.roleCardSelected,
                        { borderColor: roleData.color }
                      ]}
                      onPress={() => !loading && !sendingOtp && setSelectedRole(roleData.role)}
                    >
                      <View style={[styles.roleIconContainer, { backgroundColor: roleData.color + '20' }]}>
                        <Ionicons 
                          name={roleData.icon} 
                          size={32} 
                          color={selectedRole === roleData.role ? colors.surface : roleData.color} 
                        />
                      </View>
                      <Text style={[
                        styles.roleTitle,
                        selectedRole === roleData.role && styles.roleTitleSelected
                      ]}>
                        {roleData.role}
                      </Text>
                      <Text style={[
                        styles.roleDescription,
                        selectedRole === roleData.role && styles.roleDescriptionSelected
                      ]}>
                        {roleData.description}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={styles.scrollIndicator}>
                  <Text style={styles.scrollHint}>← Scroll to see more options →</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.button, (sendingOtp || !formData.name || !formData.email || !formData.phone) && styles.buttonDisabled]}
              onPress={sendOTP}
              disabled={sendingOtp || !formData.name || !formData.email || !formData.phone}
            >
              <Text style={styles.buttonText}>{sendingOtp ? 'Sending OTP...' : 'Send OTP'}</Text>
            </TouchableOpacity>
          </>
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
              onPress={handleSignup}
              disabled={loading || !otp.trim()}
            >
              <Text style={styles.buttonText}>{loading ? 'Creating Account...' : 'Verify & Create Account'}</Text>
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
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.linkText}>
            <Text style={styles.linkTextPrefix}>Already have an account? </Text>
            <Text style={styles.linkTextSignin}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
    paddingBottom: 40,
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
  roleSelector: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  roleContainer: {
    marginBottom: spacing.sm,
  },
  roleScrollContainer: {
    paddingHorizontal: spacing.sm,
    gap: spacing.md,
  },
  roleCard: {
    width: 160,
    height: 140,
    backgroundColor: '#F8F6F0', // White gold background
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.gray[300],
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  roleCardSelected: {
    backgroundColor: '#B8860B', // Golden green color
    borderWidth: 3,
    transform: [{ scale: 1.02 }],
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  roleIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  roleTitleSelected: {
    color: colors.surface,
  },
  roleDescription: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  roleDescriptionSelected: {
    color: colors.surface + 'CC',
  },
  scrollIndicator: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  scrollHint: {
    fontSize: 16, // Bigger
    color: '#000000', // Deep black
    fontWeight: '700', // Bolder
  },
  roleOption: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  roleOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '15',
  },
  roleText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  roleTextSelected: {
    color: colors.primary,
    fontWeight: '500',
  },
  button: {
    backgroundColor: colors.success, // Green color
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonDisabled: {
    backgroundColor: colors.gray[400],
  },
  buttonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  linkText: {
    fontSize: 14,
  },
  linkTextPrefix: {
    color: '#B8860B', // Dark yellow
    fontWeight: '700', // Bolder
  },
  linkTextSignin: {
    color: colors.success, // Green
    fontWeight: '700', // Bolder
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
});