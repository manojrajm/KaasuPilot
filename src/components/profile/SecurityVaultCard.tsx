import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Bell, ChevronRight, EyeOff, ShieldCheck, Timer } from 'lucide-react-native';

import { SecuritySettings } from '@/domain/profile/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SecurityVaultCardProps {
  security: SecuritySettings;
  onToggleBiometric: () => void;
  onTogglePrivacyCurtain: () => void;
  onSetAutoLock: (duration: 'immediate' | '1m' | '5m') => void;
  onOpenNotifications?: () => void;
}

export function SecurityVaultCard({
  security,
  onToggleBiometric,
  onTogglePrivacyCurtain,
  onSetAutoLock,
  onOpenNotifications,
}: SecurityVaultCardProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.sectionBlock}>
      <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
        Privacy & security
      </Text>

      <View
        style={[
          styles.groupedCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
            shadowColor: palette.shadowColor,
          },
        ]}>
        {/* Biometric App Lock */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.brandSoft }]}>
              <ShieldCheck color={palette.brandPrimary} size={18} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                App lock
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Require Face ID, fingerprint, or PIN
              </Text>
            </View>
          </View>
          <Switch
            value={security.biometricLockEnabled}
            onValueChange={onToggleBiometric}
            trackColor={{ false: palette.bgSubtle, true: palette.brandBorder }}
            thumbColor={security.biometricLockEnabled ? palette.brandPrimary : palette.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

        {/* Privacy Curtain */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
              <EyeOff color={palette.textPrimary} size={17} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Hide balances in app switcher
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Blurs screen when switching apps
              </Text>
            </View>
          </View>
          <Switch
            value={security.privacyCurtainEnabled}
            onValueChange={onTogglePrivacyCurtain}
            trackColor={{ false: palette.bgSubtle, true: palette.brandBorder }}
            thumbColor={security.privacyCurtainEnabled ? palette.brandPrimary : palette.textMuted}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

        {/* Auto-lock Timer */}
        <View style={styles.colRow}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
              <Timer color={palette.textPrimary} size={17} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Auto-lock timer
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Lock after inactivity
              </Text>
            </View>
          </View>

          <View style={[styles.durationBar, { backgroundColor: palette.bgSubtle }]}>
            {(['immediate', '1m', '5m'] as const).map((dur) => {
              const isSelected = security.autoLockDuration === dur;
              const label = dur === 'immediate' ? 'Instant' : dur === '1m' ? '1 min' : '5 mins';
              return (
                <Pressable
                  key={dur}
                  onPress={() => onSetAutoLock(dur)}
                  style={[
                    styles.durPill,
                    isSelected && { backgroundColor: palette.bgSurface },
                  ]}>
                  <Text
                    style={[
                      styles.durText,
                      { color: isSelected ? palette.textPrimary : palette.textSecondary },
                      isSelected && styles.durTextSelected,
                    ]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

        {/* EMI Notifications */}
        <Pressable
          onPress={onOpenNotifications}
          style={({ pressed }) => [
            styles.row,
            pressed && { backgroundColor: palette.bgSubtle },
          ]}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
              <Bell color={palette.textPrimary} size={17} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                EMI & payment reminders
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Due date alerts on your phone
              </Text>
            </View>
          </View>
          <ChevronRight color={palette.textSecondary} size={18} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  groupedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  colRow: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12.5,
  },
  durationBar: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  durPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  durText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  durTextSelected: {
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
});
