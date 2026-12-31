import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useId } from 'react';
import { StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue,
  withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAppTheme } from '@/hooks/useAppTheme';

// Positions are in the artwork's 400 x 900 coordinate space.
const scenes = {
  home:     ['#687CFF', '#20CCA6', 328, 88, 'wave'],
  activity: ['#3987F8', '#38C4BD',  60, 40, 'ledger'],
  insights: ['#598AFF', '#2ACCA2', 330, 96, 'grid'],
  loans:    ['#38B9C5', '#737CFF', 364, 70, 'rings'],
  profile:  ['#8476FB', '#46B7E9', 110, 145, 'rings'],
  cards:    ['#497FFF', '#49CDB6',  70, 72, 'wave'],
  settings: ['#6084E6', '#53B7C7', 350, 52, 'ledger'],
  lock:     ['#637FFF', '#39CDB5', 200, 144, 'rings'],
} as const;
type Scene = keyof typeof scenes;

export const AmbientArt = memo(function AmbientArt({ scene }: { scene: Scene }) {
  const { isDark } = useAppTheme();
  const [primary, secondary, cx, cy, motif] = scenes[scene];
  const id = 'light' + useId().replace(/[^a-z0-9]/gi, '');
  const stroke = isDark ? '#ABC9FF' : '#3967AE';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 400 900" preserveAspectRatio="none">
        <Defs>
          {[primary, secondary].map((color, i) => (
            <RadialGradient key={color} id={id + i} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={color} stopOpacity={isDark ? 0.29 : 0.20} />
              <Stop offset="0.52" stopColor={color} stopOpacity={isDark ? 0.11 : 0.075} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Rect x={cx - 340} y={cy - 340} width={680} height={680} fill={'url(#' + id + '0)'} />
        <Rect x={cx > 200 ? -330 : 140} y={285} width={560} height={690} fill={'url(#' + id + '1)'} />
        <G stroke={stroke} strokeWidth={0.75} opacity={isDark ? 0.13 : 0.11} fill="none">
          {motif === 'wave' && [0, 12, 30, 56, 92].map(d => (
            <Path key={d} d={'M-30 ' + (270 + d) + ' C140 ' + (90 + d) +
              ' 278 ' + (270 - d) + ' 440 ' + (20 + d)} />
          ))}
          {motif === 'rings' && [96, 115, 146, 192, 256].map(r => (
            <Circle key={r} cx={cx} cy={cy} r={r} />
          ))}
          {motif === 'ledger' && <Path d="M24 94V825 M29 208V560" strokeDasharray="2 7" />}
          {motif === 'grid' && Array.from({ length: 11 }, (_, i) => (
            <Path key={i} d={'M' + (i * 40) + ' 0v400 M0 ' + (i * 40) + 'h400'} strokeDasharray="1 5" />
          ))}
        </G>
      </Svg>
    </View>
  );
});

export function useAmbientCanvas(scene: Scene) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const scrollY = useSharedValue(0);
  const light = useSharedValue(1);
  const touch = useSharedValue(0);
  useFocusEffect(useCallback(() => {
    if (reduced) return;
    light.set(0.38);
    light.set(withTiming(1, { duration: 420 }));
  }, [light, reduced]));
  const onScroll = useAnimatedScrollHandler(event => {
    if (!reduced) scrollY.value = event.contentOffset.y;
  });
  const onTouchStart = ({ nativeEvent }: GestureResponderEvent) => {
    if (reduced) return;
    const x = Math.max(-1, Math.min(1, 2 * nativeEvent.pageX / Math.max(1, width) - 1));
    const direction = x * 0.7 + (x < 0 ? -0.3 : 0.3);
    touch.set(withSequence(withTiming(direction, { duration: 180 }), withTiming(0, { duration: 520 })));
  };
  const motion = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : light.value * (0.87 + 0.13 * Math.abs(touch.value)),
    transform: [
      { translateX: reduced ? 0 : touch.value * 14 },
      { translateY: reduced ? 0 : -Math.min(68, Math.max(-16, scrollY.value * 0.16)) },
    ],
  }));
  const background = (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      <Animated.View style={[styles.layer, motion]}>
        <AmbientArt scene={scene} />
      </Animated.View>
    </View>
  );
  return { background, onTouchStart, onScroll, scrollY };
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  layer: { position: 'absolute', left: -16, right: -16, top: -18, bottom: -70 },
});
