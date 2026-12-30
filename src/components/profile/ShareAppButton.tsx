import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Share2 } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

interface ShareAppButtonProps {
  onPress: () => void;
  versionLabel?: string;
}

export function ShareAppButton({
  onPress,
  versionLabel = 'v2.5.1 APK',
}: ShareAppButtonProps) {
  const { palette } = useAppTheme();

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
        },
        pressed && { backgroundColor: palette.bgSubtle },
      ]}>
      <View style={styles.left}>
        <View style={[styles.iconCircle, { backgroundColor: palette.brandSoft }]}>
          <Share2 color={palette.brandPrimary} size={17} strokeWidth={2} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.titleText, { color: palette.textPrimary }]}>
            Share KasuPilot
          </Text>
          <Text style={[styles.versionText, { color: palette.textSecondary }]}>
            • {versionLabel}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={[styles.shareActionText, { color: palette.brandPrimary }]}>
          Share
        </Text>
        <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  versionText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  shareActionText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
