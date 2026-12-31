import React from 'react';
import { StyleSheet, type GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type DerivedValue } from 'react-native-reanimated';
import { MotionButton } from '@/components/ui/Motion';
import { Text } from '@/components/ui/Typography';
import { useAppTheme } from '@/hooks/useAppTheme';
import { ICON_LIFT, type WaveFrame } from './tabGeometry';

type Props = {
  Icon: React.ComponentType<{ size: number; color: string; focused: boolean }>;
  label: string;
  active: boolean;
  index: number;
  frame: DerivedValue<WaveFrame>;
  action: boolean;
  onPress: (event: GestureResponderEvent) => void;
};

export function AnimatedTabItem({ Icon, label, active, action, index, frame, onPress }: Props) {
  const { palette } = useAppTheme();
  const reveal = useDerivedValue(() => frame.value.focus[index]);
  const passing = useDerivedValue(() => {
    const { position, swell, visibility } = frame.value;
    const proximity = Math.max(0, 1 - Math.abs(position - index));
    return visibility * proximity * (0.5 + 0.5 * swell) * (1 - reveal.value);
  });
  const icon = useAnimatedStyle(() => ({
    transform: [{ translateY: 12 * passing.value - ICON_LIFT * reveal.value }],
  }));
  const idle = useAnimatedStyle(() => ({
    opacity: (1 - reveal.value) * (1 - 0.86 * passing.value),
  }));
  const bubble = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: 0.78 + 0.22 * reveal.value }],
  }));
  const caption = useAnimatedStyle(() => ({
    opacity: Math.max(0, reveal.value * 2 - 1),
    transform: [{ translateY: (1 - reveal.value) * 3 }],
  }));

  return (
    <MotionButton style={styles.slot} hitSlop={0} onPress={onPress}
      accessibilityRole={action ? 'button' : 'tab'}
      accessibilityLabel={action ? 'Add transaction' : label}
      accessibilityState={action ? { expanded: active } : { selected: active }}>
      <Animated.View style={[styles.icon, icon]} pointerEvents="none">
        <Animated.View style={[styles.idle, idle, action && { backgroundColor: palette.brandSoft }]}>
          <Icon size={action ? 23 : 21} color={action ? palette.brandPrimary : palette.textSecondary} focused={false} />
        </Animated.View>
        <Animated.View style={[styles.circle, bubble, { backgroundColor: palette.brandPrimary, borderColor: palette.bgCanvas }]}>
          <Icon size={23} color={palette.textInverse} focused />
        </Animated.View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.caption, caption]}>
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}
          style={[styles.label, { color: palette.brandPrimary }]}>{label}</Text>
      </Animated.View>
    </MotionButton>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', minHeight: 48 },
  icon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  idle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  circle: {
    position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  caption: { width: '100%', alignItems: 'center', paddingHorizontal: 2 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
