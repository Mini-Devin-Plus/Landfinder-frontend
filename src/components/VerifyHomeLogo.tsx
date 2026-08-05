import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { colors, borderRadius, spacing } from '../theme/colors';

interface Props {
  size?: 'small' | 'medium' | 'large';
  variant?: 'horizontal' | 'stacked';
}

export default function VerifyHomeLogo({ size = 'medium', variant = 'horizontal' }: Props) {
  const getStyles = () => {
    switch (size) {
      case 'small':
        return {
          logoSize: 32,
          titleSize: 18,
          subtitleSize: 10,
          spacing: spacing.sm,
        };
      case 'large':
        return {
          logoSize: 280, // Even bigger and bolder logo
          titleSize: 40,
          subtitleSize: 16,
          spacing: spacing.lg,
        };
      default: // medium
        return {
          logoSize: 48,
          titleSize: 24,
          subtitleSize: 12,
          spacing: spacing.md,
        };
    }
  };

  const styleConfig = getStyles();

  if (variant === 'stacked') {
    return (
      <View style={styles.stackedContainer}>
        <Image 
          source={require('../../assets/adaptive-icon.png')} 
          style={[styles.logoImage, { 
            width: styleConfig.logoSize, 
            height: styleConfig.logoSize 
          }]} 
          resizeMode="contain"
        />
        <Text style={[styles.subtitle, { fontSize: styleConfig.subtitleSize, marginTop: spacing.md }]}>
          A Real Estate Hub
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.horizontalContainer}>
      <Image 
        source={require('../../assets/adaptive-icon.png')} 
        style={[styles.logoImage, { 
          width: styleConfig.logoSize, 
          height: styleConfig.logoSize 
        }]} 
        resizeMode="contain"
      />
      <View style={[styles.textContainer, { marginLeft: styleConfig.spacing }]}>
        <Text style={[styles.title, { fontSize: styleConfig.titleSize }]}>
          Verify<Text style={styles.titleAccent}>Home</Text>
        </Text>
        <Text style={[styles.subtitle, { fontSize: styleConfig.subtitleSize }]}>
          Real Estate Hub
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  horizontalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedContainer: {
    alignItems: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  logoImage: {
    borderRadius: borderRadius.sm,
  },
  textContainer: {
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.5,
  },
  titleAccent: {
    color: colors.success,
  },
  subtitle: {
    color: colors.text.secondary,
    fontWeight: '500',
    marginTop: 2,
  },
});