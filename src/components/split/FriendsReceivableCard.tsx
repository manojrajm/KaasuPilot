import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, Users } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import { OpenDebtorItem } from '@/hooks/useSplits';

interface FriendsReceivableCardProps {
  totalReceivablePaise: number;
  openDebtors: OpenDebtorItem[];
  onPress: () => void;
}

export function FriendsReceivableCard({
  totalReceivablePaise,
  openDebtors,
  onPress,
}: FriendsReceivableCardProps) {
  const { palette } = useAppTheme();

  if (totalReceivablePaise <= 0 || openDebtors.length === 0) {
    return null;
  }

  const previewNames = openDebtors
    .slice(0, 3)
    .map((item) => `${item.debtor.friendName} (${formatPaise(item.remainingPaise)})`)
    .join(' • ');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.brandBorder,
          shadowColor: palette.shadowColor,
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.titleLeft}>
          <View style={[styles.iconWrap, { backgroundColor: palette.brandSoft }]}>
            <Users color={palette.brandPrimary} size={17} strokeWidth={2} />
          </View>
          <View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              Friends owe you
            </Text>
            <Text style={[styles.subCount, { color: palette.textSecondary }]}>
              {openDebtors.length} pending {openDebtors.length === 1 ? 'share' : 'shares'}
            </Text>
          </View>
        </View>

        <View style={styles.rightWrap}>
          <Text style={[styles.amountText, { color: palette.brandPrimary }]}>
            {formatPaise(totalReceivablePaise)}
          </Text>
          <ChevronRight color={palette.textSecondary} size={16} strokeWidth={2} />
        </View>
      </View>

      <Text style={[styles.previewNames, { color: palette.textSecondary }]} numberOfLines={1}>
        {previewNames}
        {openDebtors.length > 3 ? ` +${openDebtors.length - 3} more` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.82,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  subCount: {
    fontSize: 12.5,
  },
  rightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amountText: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  previewNames: {
    fontSize: 12.5,
  },
});
