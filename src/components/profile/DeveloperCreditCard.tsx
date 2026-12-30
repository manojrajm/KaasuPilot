import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Code2 } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

interface DeveloperCreditCardProps {
  onPress: () => void;
  developerName?: string;
  role?: string;
}

export function DeveloperCreditCard({
  onPress,
  developerName = 'Manoj Raj',
  role = 'App creator',
}: DeveloperCreditCardProps) {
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
        <View style={[styles.iconCircle, { backgroundColor: palette.bgSubtle }]}>
          <Code2 color={palette.textPrimary} size={17} strokeWidth={1.9} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.nameText, { color: palette.textPrimary }]}>
            {developerName}
          </Text>
          <Text style={[styles.roleText, { color: palette.textSecondary }]}>
            • {role}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={[styles.viewProfileText, { color: palette.textSecondary }]}>
          About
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
  nameText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  roleText: {
    fontSize: 12.5,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewProfileText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
});
