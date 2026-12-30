import { useStage } from '@/components/ui/Presentation';
import { MotionButton } from '@/components/ui/Motion';
import React from 'react';
import { Text } from '@/components/ui/Typography';
import { StyleSheet, View } from 'react-native';
import { Camera, MessageSquareText, Mic, Plus } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

interface QuickActionDockProps {
  onPressAddManual?: (event: import('react-native').GestureResponderEvent) => void;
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
  const stage = useStage();
  const { palette } = useAppTheme();

  return (
    <View style={styles.dockContainer}>
      <MotionButton
        onPress={onPressAddManual}
        style={styles.actionBtn}>
        <View style={[styles.iconCircle, { backgroundColor: palette.brandSoft }]}>
          <Plus color={palette.brandPrimary} size={20} strokeWidth={2.2} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Add</Text>
      </MotionButton>

      <MotionButton
        onPress={(event) => { stage.remember(event); onPressVoice?.(); }}
        style={styles.actionBtn}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSurface }]}>
          <Mic color={palette.textPrimary} size={19} strokeWidth={1.85} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Voice</Text>
      </MotionButton>

      <MotionButton
        onPress={(event) => { stage.remember(event); onPressScan?.(); }}
        style={styles.actionBtn}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSurface }]}>
          <Camera color={palette.textPrimary} size={19} strokeWidth={1.85} />
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Scan bill</Text>
      </MotionButton>

      <MotionButton
        onPress={onPressSms ?? onPressReplayVideo}
        style={styles.actionBtn}>
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSurface }]}>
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
              <Text style={[styles.badgeText, { color: palette.textInverse }]}>
                {smsPendingCount > 9 ? '9+' : smsPendingCount}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.actionLabel, { color: palette.textPrimary }]}>Bank SMS</Text>
      </MotionButton>
    </View>
  );
}

const styles = StyleSheet.create({
  dockContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 18,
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
