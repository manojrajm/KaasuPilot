import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { PiggyBank, RefreshCw } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { Paise } from '@/domain/money/paise';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SalaryRolloverCardProps {
  previousBalancePaise: Paise;
  onCarryForward: () => void;
  onMoveToSavings: () => void;
}

export function SalaryRolloverCard({
  previousBalancePaise,
  onCarryForward,
  onMoveToSavings,
}: SalaryRolloverCardProps) {
  const { palette } = useAppTheme();
  const formattedAmount = formatPaise(previousBalancePaise);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.brandBorder,
          shadowColor: palette.shadowColor,
        },
      ]}>
      <View style={styles.headerRow}>
        <Text style={[styles.kicker, { color: palette.brandPrimary }]}>
          Previous cycle surplus
        </Text>
        <View style={[styles.surplusPill, { backgroundColor: palette.incomeSoft }]}>
          <Text style={[styles.surplusPillText, { color: palette.incomePositive }]}>
            Saved
          </Text>
        </View>
      </View>

      <View style={styles.contentBody}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          You have{' '}
          <Text style={[styles.amountHighlight, { color: palette.incomePositive }]}>
            {formattedAmount}
          </Text>{' '}
          left over from last cycle.
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Add it to this month’s spending budget or set it aside in savings.
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onCarryForward}
          style={({ pressed }) => [
            styles.carryBtn,
            { backgroundColor: palette.bgSubtle },
            pressed && styles.btnPressed,
          ]}>
          <RefreshCw color={palette.textPrimary} size={15} strokeWidth={2} />
          <Text style={[styles.carryBtnText, { color: palette.textPrimary }]}>
            Add to budget
          </Text>
        </Pressable>

        <Pressable
          onPress={onMoveToSavings}
          style={({ pressed }) => [
            styles.savingsBtn,
            { backgroundColor: palette.brandPrimary },
            pressed && styles.btnPressed,
          ]}>
          <PiggyBank color={palette.textInverse} size={15} strokeWidth={2} />
          <Text style={[styles.savingsBtnText, { color: palette.textInverse }]}>Move to savings</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    fontSize: 13,
    fontWeight: '600',
  },
  surplusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  surplusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  contentBody: {
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  amountHighlight: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  carryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  carryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  savingsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  savingsBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  btnPressed: {
    opacity: 0.78,
  },
});
