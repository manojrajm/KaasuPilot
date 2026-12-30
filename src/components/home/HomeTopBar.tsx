import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Lock, PieChart, Settings } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

interface HomeTopBarProps {
  userName?: string;
  onPressMenu?: () => void;
  onPressAnalytics?: () => void;
  onPressLock?: () => void;
  onPressSettings?: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeTopBar({
  userName,
  onPressMenu,
  onPressAnalytics,
  onPressLock,
  onPressSettings,
}: HomeTopBarProps) {
  const { palette } = useAppTheme();
  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPressMenu || onPressSettings}
        hitSlop={6}
        style={({ pressed }) => [styles.leftBrand, pressed && styles.brandPressed]}>
        <Image
          source={require('@/assets/images/KPLogooo.png')}
          style={[
            styles.logoBadge,
            { borderColor: palette.borderHairline },
          ]}
          contentFit="cover"
        />
        <View style={{ flexShrink: 1 }}>
          <Text numberOfLines={1} style={[styles.greetingText, { color: palette.textSecondary }]}>
            {getGreeting()}{firstName ? `, ${firstName}` : ''}
          </Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.brandTitle, { color: palette.textPrimary }]}>
            KasuPilot
          </Text>
        </View>
      </Pressable>

      <View style={styles.rightActionsRow}>
        {onPressAnalytics ? (
          <Pressable
            onPress={onPressAnalytics}
            hitSlop={4}
            accessibilityLabel="Monthly insights"
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: palette.bgSurface,
                borderColor: palette.borderHairline,
              },
              pressed && styles.btnPressed,
            ]}>
            <PieChart color={palette.textPrimary} size={18} strokeWidth={1.85} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPressLock}
          hitSlop={4}
          accessibilityLabel="App security"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
            },
            pressed && styles.btnPressed,
          ]}>
          <Lock color={palette.textPrimary} size={18} strokeWidth={1.85} />
        </Pressable>

        <Pressable
          onPress={onPressSettings}
          hitSlop={4}
          accessibilityLabel="Profile and settings"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
            },
            pressed && styles.btnPressed,
          ]}>
          <Settings color={palette.textPrimary} size={18} strokeWidth={1.85} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    width: '100%',
  },
  leftBrand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandPressed: {
    opacity: 0.78,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
});
