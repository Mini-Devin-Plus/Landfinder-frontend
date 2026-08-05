import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import VerifyHomeLogo from '../components/VerifyHomeLogo';
import { BetaUserNotice } from '../components/mvp/BetaUserNotice';
import { colors, spacing } from '../theme/colors';

type Props = {
  navigation: any;
};

export default function SplashScreen({ navigation }: Props) {
  const scrollAnim = useRef(new Animated.Value(0)).current;
  const screenWidth = Dimensions.get('window').width;

  useEffect(() => {
    const startScrolling = () => {
      scrollAnim.setValue(screenWidth); // Start from right side
      Animated.loop(
        Animated.timing(scrollAnim, {
          toValue: -screenWidth * 2, // Move further left
          duration: 20000, // Slower for better readability
          useNativeDriver: true,
        }),
        { iterations: -1 } // Infinite loop
      ).start();
    };
    startScrolling();
  }, [screenWidth]);

  return (
    <View style={styles.container}>
      {/* Scrolling Top Bar */}
      <View style={styles.scrollingContainer}>
        <Animated.View style={[styles.scrollingText, { transform: [{ translateX: scrollAnim }] }]}>
          <Text style={styles.scrollText1}>VerifyHome, Own by LANDFINDER & SONS ROYAL HOMES. </Text>
          <Text style={styles.scrollText2}>Manage by: TRADILINK AFRICA SOLUTION LIMITED </Text>
          <Text style={styles.scrollText1}>VerifyHome, Own by LANDFINDER & SONS ROYAL HOMES. </Text>
          <Text style={styles.scrollText2}>Manage by: TRADILINK AFRICA SOLUTION LIMITED</Text>
        </Animated.View>
      </View>

      <View style={styles.content}>
        <VerifyHomeLogo size="large" variant="stacked" />
        <BetaUserNotice />
      </View>
      
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.button}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
        
        {/* Sales Copy */}
        <View style={styles.salesCopy}>
          <Text style={styles.salesTitle}>🏠 Nigeria's Most Trusted Real Estate Platform</Text>
          <Text style={styles.salesText}>
            ✓ Verified Properties Only  ✓ Secure Transactions  ✓ Escrow Protection  ✓ No Fake Listings
          </Text>
          <Text style={styles.salesSubtext}>
            Join thousands of satisfied customers finding their dream homes safely
          </Text>
          <Text style={styles.tagline}>Trust. Verify. Secure.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface, // Back to original color
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    paddingVertical: 60,
  },
  scrollingContainer: {
    height: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    overflow: 'hidden',
    marginHorizontal: -spacing.xxl,
    marginTop: -20, // Reduced negative margin
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  scrollingText: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    minWidth: Dimensions.get('window').width * 2, // Make it wider to ensure continuous scroll
  },
  scrollText1: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E90FF', // Golden blue
    marginRight: spacing.sm,
  },
  scrollText2: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DAA520', // Greenish gold
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagline: {
    fontSize: 22,
    color: colors.success, // Back to original green color
    fontWeight: '800', // Keep bolder
    marginTop: spacing.xxxl,
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  footer: {
    paddingBottom: 20,
  },
  button: {
    backgroundColor: colors.success,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonText: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '700',
  },
  salesCopy: {
    marginTop: spacing.xl,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: spacing.lg,
    borderRadius: 12,
  },
  salesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary, // Back to original text color
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  salesText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary, // Back to original text color
    textAlign: 'center',
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  salesSubtext: {
    fontSize: 12,
    color: colors.text.secondary, // Back to original secondary text color
    textAlign: 'center',
    fontStyle: 'italic',
  },
});