import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { colors, borderRadius, spacing } from '../theme/colors';

interface Props {
  size?: 'small' | 'medium' | 'large';
  variant?: 'horizontal' | 'stacked';
}

export default function LandfinderLogo({ size = 'medium', variant = 'horizontal' }: Props) {
  const getStyles = () => {
    switch (size) {
      case 'small':
        return { logoSize: 32, titleSize: 18, subtitleSize: 10, gap: spacing.sm };
      case 'large':
        return { logoSize: 280, titleSize: 40, subtitleSize: 16, gap: spacing.lg };
      default:
        return { logoSize: 48, titleSize: 24, subtitleSize: 12, gap: spacing.md };
    }
  };

  const cfg = getStyles();

  if (variant === 'stacked') {
    return (
      <View style={styles.stackedContainer}>
        <Image
          source={require('../assets/adaptive-icon.png')}
          style={[styles.logoImage, { width: cfg.logoSize, height: cfg.logoSize }]}
          resizeMode="contain"
        />
        <Text style={[styles.title, { fontSize: cfg.titleSize, marginTop: spacing.md }]}>
          Land<Text style={styles.titleAccent}>finder</Text>
        </Text>
        <Text style={[styles.subtitle, { fontSize: cfg.subtitleSize }]}>
          Find It. Verify It. Own It.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.horizontalContainer}>
      <Image
        source={require('../assets/adaptive-icon.png')}
        style={[styles.logoImage, { width: cfg.logoSize, height: cfg.logoSize }]}
        resizeMode="contain"
      />
      <View style={[styles.textContainer, { marginLeft: cfg.gap }]}>
        <Text style={[styles.title, { fontSize: cfg.titleSize }]}>
          Land<Text style={styles.titleAccent}>finder</Text>
        </Text>
        <Text style={[styles.subtitle, { fontSize: cfg.subtitleSize }]}>
          Find It. Verify It. Own It.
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
  logoImage: {
    borderRadius: borderRadius.sm,
  },
  textContainer: {
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    color: colors.surface,
    letterSpacing: -0.5,
  },
  titleAccent: {
    color: colors.secondary,
  },
  subtitle: {
    color: colors.gray[200],
    fontWeight: '500',
    marginTop: 2,
  },
});
