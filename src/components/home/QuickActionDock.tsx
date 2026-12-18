import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, MessageSquareText, Mic, Plus } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

interface QuickActionDockProps {
  onPressAddManual?: () => void;
  onPressVoice?: () => void;
  onPressScan?: () => void;
  onPressSms?: () => void;
  onPressReplayVideo?: () => void;
  smsPendingCount?: number;
}

export function QuickActionDock({
  onPressAddManual,
  onPressVoice,
  onPressScan,
  onPressSms,
  onPressReplayVideo,
  smsPendingCount = 0,
}: QuickActionDockProps) {
  const { palette } = useAppTheme();

  return (
    <View
      style={[
        styles.dockContainer,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
          shadowColor: palette.shadowColor,
        },
      ]}>
      <Pressable
        onPress={onPressAddManual}
        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
        <View style={[styles.iconCircle, { backgroundColor: palette.brandSoft }]}>
          <Plus color={palette.brandPrimary} size={20} strokeWidth={2.2} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Add</Text>
      </Pressable>

      <Pressable
        onPress={onPressVoice}
        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSubtle }]}>
          <Mic color={palette.textPrimary} size={19} strokeWidth={1.85} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Voice</Text>
      </Pressable>

      <Pressable
        onPress={onPressScan}
        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSubtle }]}>
          <Camera color={palette.textPrimary} size={19} strokeWidth={1.85} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Scan bill</Text>
      </Pressable>

      <Pressable
        onPress={onPressSms ?? onPressReplayVideo}
        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSubtle }]}>
          <MessageSquareText color={palette.textPrimary} size={19} strokeWidth={1.85} />
          {smsPendingCount > 0 ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: palette.brandPrimary,
                  borderColor: palette.bgSurface,
                },
              ]}>
              <Text style={styles.badgeText}>
                {smsPendingCount > 9 ? '9+' : smsPendingCount}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Bank SMS</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  dockContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
});
