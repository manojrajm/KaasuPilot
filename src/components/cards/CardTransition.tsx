import React, { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';

// Only geometry travels between screens. Never snapshot a card or its revealed face.
type Origin = { x: number; y: number; width: number; time: number };
const OriginContext = createContext<{
  record: (value: Origin | null) => void;
  read: () => Origin | null;
} | null>(null);

export function CardTransitionProvider({ children }: React.PropsWithChildren) {
  const origin = useRef<Origin | null>(null);
  const transition = React.useMemo(() => ({
    record: (value: Origin | null) => { origin.current = value; },
    read: () => origin.current,
  }), []);
  return <OriginContext.Provider value={transition}>{children}</OriginContext.Provider>;
}

export function useCardOrigin() {
  const origin = useContext(OriginContext);
  return (event: GestureResponderEvent, width: number, height: number) => {
    if (!origin) return;
    const { pageX, pageY, locationX, locationY } = event.nativeEvent;
    const x = pageX - locationX + width / 2;
    const y = pageY - locationY + height / 2;
    origin.record(Number.isFinite(x + y) ? { x, y, width, time: Date.now() } : null);
  };
}

export function CardReveal({ children }: React.PropsWithChildren) {
  const origin = useContext(OriginContext);
  const target = useRef<React.ComponentRef<typeof View>>(null);
  const reduced = useReducedMotion();
  const start = useSharedValue({ x: 0, y: 0, scale: 1 });
  const remaining = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: start.value.x * remaining.value },
      { translateY: start.value.y * remaining.value },
      { scale: 1 + (start.value.scale - 1) * remaining.value },
    ],
  }));

  useLayoutEffect(() => {
    const from = origin?.read();
    if (!from || reduced || Date.now() - from.time > 1500) return;
    let active = true;
    target.current?.measureInWindow((x, y, width, height) => {
      if (!active || !width || !height) return;
      origin?.record(null);
      start.set({ x: from.x - x - width / 2, y: from.y - y - height / 2, scale: from.width / width });
      remaining.set(1);
      remaining.set(withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }));
    });
    return () => { active = false; };
  }, [origin, reduced, remaining, start]);
  return <Animated.View ref={target} collapsable={false} style={style}>{children}</Animated.View>;
}
