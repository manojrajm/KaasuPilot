import { Image } from 'expo-image';
import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { Camera, Pencil } from 'lucide-react-native';

import { UserProfile } from '@/domain/profile/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface PilotIdentityCardProps {
  profile: UserProfile;
  onEdit: () => void;
  onPressAvatar?: () => void;
}

export function PilotIdentityCard({
  profile,
  onEdit,
  onPressAvatar,
}: PilotIdentityCardProps) {
  const { palette } = useAppTheme();

  const initials = profile.name
    ? profile.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase())
        .slice(0, 2)
        .join('')
    : 'KP';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
          shadowColor: palette.shadowColor,
        },
      ]}>
      <Pressable
        onPress={onPressAvatar}
        disabled={!onPressAvatar}
        style={({ pressed }) => [styles.avatarContainer, pressed && styles.pressed]}>
        <View
          style={[
            styles.avatarCircle,
            {
              backgroundColor: palette.brandSoft,
              borderColor: palette.brandBorder,
            },
          ]}>
          {profile.photoUri ? (
            <Image
              source={{ uri: profile.photoUri }}
              style={styles.avatarImage}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <Text style={[styles.avatarInitials, { color: palette.brandPrimary }]}>
              {initials}
            </Text>
          )}
        </View>

        {onPressAvatar ? (
          <View
            style={[
              styles.cameraPill,
              {
                backgroundColor: palette.brandPrimary,
                borderColor: palette.bgSurface,
              },
            ]}>
            <Camera color="#FFFFFF" size={11} strokeWidth={2.2} />
          </View>
        ) : null}
      </Pressable>

      <View style={styles.infoColumn}>
        <Text style={[styles.nameText, { color: palette.textPrimary }]} numberOfLines={1}>
          {profile.name || 'Your Name'}
        </Text>
        <Text style={[styles.subText, { color: palette.textSecondary }]}>
          Personal account • On-device
        </Text>
      </View>

      <Pressable
        onPress={onEdit}
        hitSlop={8}
        style={({ pressed }) => [
          styles.editBtn,
          { backgroundColor: palette.bgSubtle },
          pressed && styles.pressed,
        ]}>
        <Pencil color={palette.textPrimary} size={14} strokeWidth={2} />
        <Text style={[styles.editBtnText, { color: palette.textPrimary }]}>Edit</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '700',
  },
  cameraPill: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoColumn: {
    flex: 1,
    gap: 2,
  },
  nameText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subText: {
    fontSize: 13,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
