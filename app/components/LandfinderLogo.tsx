import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { colors, spacing } from '../theme/colors';

interface Props {
  size?: 'small' | 'medium' | 'large';
  variant?: 'horizontal' | 'stacked';
}

export default function LandfinderLogo({ size = 'medium', variant = 'horizontal' }: Props) {
  const getStyles = () => {
    switch (size) {
      case 'small':
        return { iconSize: 32, titleSize: 18, subtitleSize: 10 };
      case 'large':
        return { iconSize: 64, titleSize: 40, subtitleSize: 16 };
      default:
        return { iconSize: 48, titleSize: 24, subtitleSize: 12 };
    }
  };

  const cfg = getStyles();

  if (variant === 'stacked') {
    return (
      <View style={styles.stackedContainer}>
        <Image
          source={require('../assets/icon.png')}
          style={{ width: cfg.iconSize, height: cfg.iconSize }}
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
        source={require('../assets/icon.png')}
        style={{ width: cfg.iconSize, height: cfg.iconSize }}
        resizeMode="contain"
      />
      <View style={[styles.textContainer, { marginLeft: spacing.sm }]}>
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
