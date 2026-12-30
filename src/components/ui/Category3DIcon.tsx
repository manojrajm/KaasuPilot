import { useAppTheme } from '@/hooks/useAppTheme';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming, withSequence } from 'react-native-reanimated';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Category3DIconProps {
  emoji: string;
  color: string;
  gradientColors?: [string, string];
  size?: number;
  selected?: boolean;
}

export function Category3DIcon({
  emoji,
  color,
  gradientColors,
  size = 46,
  selected = false,
}: Category3DIconProps) {
  const { experience, palette } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const reduced = reduceMotion || !experience.threeVaultEnabled;
  const lift = useAnimatedStyle(() => ({
    transform: [
      { translateY: withTiming(selected && !reduced ? -3 : 0, { duration: 140 }) },
      { rotateZ: selected && !reduced
        ? withSequence(withTiming('-4deg', { duration: 80 }), withTiming('0deg', { duration: 140 }))
        : '0deg' },
    ],
  }));
  const borderRadius = Math.round(size * 0.34);
  const primaryColor = gradientColors?.[0] || color;

  return (
    <Animated.View
      style={[
        styles.iconContainer,
        lift,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: primaryColor,
          borderColor: selected ? palette.brandPrimary : 'rgba(255, 255, 255, 0.25)',
          borderWidth: selected ? 2.5 : 1,
          shadowColor: primaryColor,
          elevation: selected ? 4 : 0,
          shadowOpacity: selected ? 0.18 : 0,
        },
      ]}>
      {/* 3D Specular Highlight (Simulating overhead glass reflection) */}
      <View
        style={[
          styles.specularShine,
          {
            width: size * 0.7,
            height: size * 0.35,
            borderTopLeftRadius: borderRadius,
            borderTopRightRadius: borderRadius,
          },
        ]}
      />

      {/* 3D Deep Ground Shadow */}
      <View
        style={[
          styles.bottomDepthShadow,
          {
            width: size,
            height: size * 0.4,
            borderBottomLeftRadius: borderRadius,
            borderBottomRightRadius: borderRadius,
          },
        ]}
      />

      {/* Central Action Glyph */}
      <Text
        style={[
          styles.emojiText,
          {
            fontSize: Math.round(size * 0.52),
          },
        ]}>
        {emoji}
      </Text>

      {/* Selected Halo Ring */}
      {selected ? (
        <View
          style={[
            styles.selectionRing,
            {
              borderColor: palette.brandPrimary,
              borderRadius: borderRadius + 4,
            },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
  },
  specularShine: {
    position: 'absolute',
    top: 0,
    left: '15%',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  bottomDepthShadow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
  },
  emojiText: {
    zIndex: 10,
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  selectionRing: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    backgroundColor: 'rgba(49, 91, 216, 0.08)',
  },
});
