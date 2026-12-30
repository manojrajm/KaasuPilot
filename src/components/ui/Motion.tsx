import { scheduleOnRN } from 'react-native-worklets';
import React from 'react';
import { PanResponder, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, FadeInDown, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';

export const MotionSurface = Animated.createAnimatedComponent(Pressable);
const ease = Easing.out(Easing.cubic);

// Animate the surface, keeping its layout and surrounding controls in place.
export function MotionButton({ style, onPressIn, onPressOut, ...props }:
  Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();
  const feedback = useAnimatedStyle(() => ({
    opacity: 1 - progress.value * 0.18,
    transform: [{ scale: reduced ? 1 : 1 - progress.value * 0.03 }],
  }));
  return (
    <MotionSurface
      accessibilityRole="button"
      hitSlop={4}
      {...props}
      style={[style, feedback]}
      onPressIn={(event) => {
        progress.value = withTiming(1, { duration: 80 });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        progress.value = withTiming(0, { duration: 140, easing: ease });
        onPressOut?.(event);
      }}
    />
  );
}

export const popupIn = ZoomIn.duration(230).easing(ease)
  .withInitialValues({ transform: [{ scale: 0.9 }] });

export const sheetIn = FadeInDown.duration(300).easing(ease)
  .withInitialValues({ opacity: 0, transform: [{ translateY: 100 }] });

export function usePageTurn() {
  const offset = useSharedValue(0);
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    opacity: 1 - Math.abs(offset.value) / 32,
    transform: [{ translateX: offset.value }],
  }));
  const turn = (direction: -1 | 1) => {
    if (reduced) return;
    offset.set(20 * direction);
    offset.set(withTiming(0, { duration: 180, easing: ease }));
  };
  return { style, turn };
}

// Only the header owns the drag. Scrolling a long list cannot dismiss its sheet.
export function useSheetDrag(onClose: () => void) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(reduced ? 0 : 100);
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : offset.value }],
    opacity: Math.max(0, 1 - offset.value / 320),
  }));
  const dismiss = () => {
    if (reduced) {
      onClose();
      return;
    }
    offset.set(withTiming(320, { duration: 220 }, (done) => {
      if (done) scheduleOnRN(onClose);
    }));
  };
  const reset = () => offset.set(withTiming(0, { duration: 140 }));
  const { panHandlers } = PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dy, dx }) => dy > 8 && dy > Math.abs(dx),
    onPanResponderMove: (_, { dy }) => offset.set(Math.max(0, dy)),
    onPanResponderRelease: (_, { dy, vy }) => {
      if (dy > 90 || (dy > 30 && vy > 0.8)) dismiss();
      else reset();
    },
    onPanResponderTerminate: reset,
  });
  const prepare = () => {
    if (!reduced) offset.set(100);
    offset.set(withTiming(0, { duration: 300, easing: ease }));
  };
  return { dragStyle, panHandlers, dismiss, prepare };
}
