import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedProps, type DerivedValue } from 'react-native-reanimated';
import { useAppTheme } from '@/hooks/useAppTheme';
import { tabBarPath, waveCurve, type WaveFrame } from './tabGeometry';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export function CurvedTabBackground({ frame, width, height }: {
  frame: DerivedValue<WaveFrame>;
  width: number;
  height: number;
}) {
  const { palette } = useAppTheme();
  const path = useAnimatedProps(() => {
    const { position, visibility, swell, lean } = frame.value;
    return { d: tabBarPath(width, height, position, visibility, swell, lean) };
  });
  const rim = useAnimatedProps(() => {
    const { position, visibility, swell, lean } = frame.value;
    return {
      d: waveCurve(width, position, visibility, swell, lean),
      strokeOpacity: visibility * (0.22 + 0.65 * swell),
    };
  });
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <AnimatedPath animatedProps={path} fill={palette.tabBarBg} stroke={palette.tabBarBorder}
        strokeWidth={StyleSheet.hairlineWidth} />
      <AnimatedPath animatedProps={rim} fill="none" stroke={palette.brandPrimary}
        strokeLinecap="round" strokeWidth={2} />
    </Svg>
  );
}
