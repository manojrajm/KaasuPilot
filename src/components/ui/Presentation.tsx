import { useFocusEffect } from 'expo-router';
import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { Dimensions, type GestureResponderEvent, type ViewProps } from 'react-native';
import Animated, {
  Easing, Extrapolation, interpolate, useAnimatedStyle, useReducedMotion,
  useSharedValue, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAppTheme } from '@/hooks/useAppTheme';

type Point = { x: number; y: number };
type Stage = {
  depth: SharedValue<number>;
  visit: (index: number) => number;
  remember: (event: { nativeEvent: Pick<GestureResponderEvent['nativeEvent'], 'pageX' | 'pageY'> }) => void;
  takeOrigin: () => Point | null;
};
const StageContext = createContext<Stage | null>(null);
const settle = Easing.bezier(0.22, 1, 0.36, 1);
const move = Easing.bezier(0.4, 0, 0.2, 1);

export function Presentation({ children }: React.PropsWithChildren) {
  const { palette } = useAppTheme();
  const reduced = useReducedMotion();
  const depth = useSharedValue(0);
  const last = useRef(0);
  const point = useRef<Point | null>(null);
  const stage = useMemo<Stage>(() => ({
    depth,
    visit(index) {
      const direction = Math.sign(index - last.current);
      last.current = index;
      return direction;
    },
    remember({ nativeEvent }) {
      const { pageX: x, pageY: y } = nativeEvent;
      point.current = Number.isFinite(x + y) && x + y > 0 ? { x, y } : null;
    },
    takeOrigin() {
      const origin = point.current;
      point.current = null;
      return origin;
    },
  }), [depth]);
  const behind = useAnimatedStyle(() => ({
    flex: 1,
    backgroundColor: palette.bgCanvas,
    transform: [{ scale: reduced ? 1 : 1 - depth.value * 0.03 }],
    borderRadius: reduced ? 0 : 22 * depth.value,
    overflow: 'hidden',
  }));

  return (
    <StageContext.Provider value={stage}>
      <Animated.View style={behind}>{children}</Animated.View>
    </StageContext.Provider>
  );
}

export function useStage() {
  const stage = useContext(StageContext);
  if (!stage) throw new Error('Missing presentation stage');
  return stage;
}

export function TabPage({ index, style, ...props }: ViewProps & { index: number }) {
  const stage = useStage();
  const reduced = useReducedMotion();
  const offset = useSharedValue(0);
  useFocusEffect(useCallback(() => {
    const direction = stage.visit(index);
    if (reduced || !direction) return;
    offset.set(28 * direction);
    offset.set(withTiming(0, { duration: 320, easing: move }));
  }, [index, offset, reduced, stage]));
  const transition = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    opacity: 1 - Math.abs(offset.value) / 56,
  }));
  return <Animated.View {...props} style={[style, transition]} />;
}

// The origin is transient screen geometry. No record or image is stored here.
export function useReveal(visible: boolean, onClose: () => void, kind: 'entry' | 'info') {
  const { experience } = useAppTheme();
  const stage = useStage();
  const reduced = useReducedMotion();
  const tilt = !reduced && experience.threeVaultEnabled;
  const progress = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const entry = kind === 'entry';
  const duration = reduced ? 90 : entry ? 360 : 240;
  const closing = useRef(false);

  useLayoutEffect(() => {
    if (!visible) return;
    closing.current = false;
    const { width, height } = Dimensions.get('window');
    const point = stage.takeOrigin();
    x.set((point?.x ?? width / 2) - width / 2);
    y.set((point?.y ?? height * (entry ? 0.94 : 0.5)) - height * (entry ? 0.56 : 0.5));
    progress.set(0);
    progress.set(withTiming(1, { duration, easing: move }));
    stage.depth.set(withTiming(1, { duration: 170, easing: settle }));
    return () => {
      stage.depth.set(withTiming(0, { duration: 180 }));
    };
  }, [visible, entry, stage, progress, x, y, duration]);

  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    const exit = reduced ? 80 : entry ? 235 : 160;
    stage.depth.set(withTiming(0, { duration: exit }));
    progress.set(withTiming(0, { duration: exit, easing: move }, (complete) => {
      if (complete) scheduleOnRN(onClose);
    }));
  };
  const backdrop = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.45], [0, 1], Extrapolation.CLAMP),
  }));
  const surface = useAnimatedStyle(() => {
    const p = progress.value;
    const t = reduced ? 0 : 1 - p;
    const scale = entry ? 1 - t * 0.86 : interpolate(t, [0, 0.23, 1], [1, 1.01, 0.90]);
    return {
      opacity: reduced ? p : Math.min(1, p * 6),
      transform: [
        { perspective: 1100 },
        { translateX: t * x.value },
        { translateY: t * y.value },
        { rotateX: (tilt && entry ? t * 6 : 0) + 'deg' },
        { scaleX: scale },
        { scaleY: entry ? 1 - t * 0.935 : scale },
      ],
    };
  });
  const content = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : interpolate(progress.value, [0.38, 0.93], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: reduced ? 0 : 10 * (1 - progress.value) }],
  }));
  const cross = useAnimatedStyle(() => ({
    transform: [{ rotate: (reduced ? 0 : -45 * (1 - progress.value)) + 'deg' }],
  }));
  return { backdrop, surface, content, cross, dismiss };
}
