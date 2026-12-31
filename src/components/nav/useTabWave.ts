import { useCallback, useLayoutEffect } from 'react';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { restingWave, sampleWave, waveDuration } from './tabGeometry';

export function useTabWave(selected: number) {
  const reduced = useReducedMotion();
  const trip = useSharedValue({ from: restingWave(selected), target: selected, duration: 500 });
  const elapsed = useSharedValue(500);
  const frame = useDerivedValue(() => {
    const { from, target, duration } = trip.value;
    return sampleWave(from, target, elapsed.value, duration);
  });

  const moveTo = useCallback((destination: number) => {
    scheduleOnUI(() => {
      'worklet';
      if (trip.value.target === destination && !reduced) return;
      const current = frame.value;
      if (reduced || current.visibility === 0) {
        trip.value = { from: restingWave(destination), target: destination, duration: 500 };
        elapsed.value = 500;
        return;
      }
      const duration = destination < 0 ? 200 : waveDuration(Math.abs(destination - current.position));
      trip.value = { from: current, target: destination, duration };
      elapsed.value = 0;
      elapsed.value = withTiming(duration, { duration, easing: Easing.linear });
    });
  }, [elapsed, frame, reduced, trip]);

  // Back navigation and closing Add also drive the wave. A route arriving
  // after a tap must not restart the animation that's already in progress.
  useLayoutEffect(() => moveTo(selected), [moveTo, selected]);
  return { frame, moveTo, reduced };
}
