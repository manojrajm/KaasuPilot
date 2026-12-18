import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, CreditCard, Landmark, Repeat } from 'lucide-react-native';

import { formatCompactPaise, formatPaise } from '@/domain/money/format';
import { OutflowsBreakdown, SafeToSpendResult } from '@/domain/budget/safeToSpend';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SafeToSpendHeroProps {
  safeToSpend: SafeToSpendResult;
  outflows: OutflowsBreakdown;
  onPressDetails?: () => void;
}

export function SafeToSpendHero({
  safeToSpend,
  outflows,
  onPressDetails,
}: SafeToSpendHeroProps) {
  const { palette } = useAppTheme();

  const statusColor =
    safeToSpend.statusLevel === 'healthy'
      ? palette.brandPrimary
      : safeToSpend.statusLevel === 'caution'
      ? palette.cautionAmber
      : palette.alertCrimson;

  const statusLabel =
    safeToSpend.statusLevel === 'healthy'
      ? 'Healthy budget'
      : safeToSpend.statusLevel === 'caution'
      ? 'Watch spending'
      : 'Tight budget';

  return (
    <Pressable
      onPress={onPressDetails}
      style={({ pressed }) => [
        styles.heroCard,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
          shadowColor: palette.shadowColor,
        },
        pressed && styles.pressed,
      ]}>
      {/* Top Row */}
      <View style={styles.topRow}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          Daily budget left
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: palette.bgSubtle }]}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: palette.textPrimary }]}>
            {statusLabel}
          </Text>
          <ChevronRight color={palette.textSecondary} size={13} strokeWidth={2} />
        </View>
      </View>

      {/* Main Amount */}
      <View style={styles.amountRow}>
        <Text style={[styles.amountText, { color: palette.textPrimary }]}>
          {formatPaise(safeToSpend.safeToSpendTodayPaise)}
        </Text>
        <Text style={[styles.perDayText, { color: palette.textSecondary }]}>
          / day
        </Text>
      </View>

      {/* Context Row */}
      <View style={[styles.metricsRow, { borderTopColor: palette.borderHairline }]}>
        <View style={styles.metricBlock}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Days to salary
          </Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {safeToSpend.daysUntilNextIncome} days
          </Text>
        </View>

        <View style={[styles.dividerV, { backgroundColor: palette.borderHairline }]} />

        <View style={styles.metricBlock}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Bills & EMIs set aside
          </Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {formatCompactPaise(safeToSpend.totalCommittedPaise)}
          </Text>
        </View>
      </View>

      {/* Breakdown Chips */}
      <View style={styles.chipsRow}>
        <View style={[styles.chip, { backgroundColor: palette.bgSubtle }]}>
          <Landmark color={palette.textSecondary} size={13} strokeWidth={2} />
          <Text style={[styles.chipText, { color: palette.textSecondary }]}>
            EMI {formatCompactPaise(outflows.emiPaise)}
          </Text>
        </View>

        <View style={[styles.chip, { backgroundColor: palette.bgSubtle }]}>
          <CreditCard color={palette.textSecondary} size={13} strokeWidth={2} />
          <Text style={[styles.chipText, { color: palette.textSecondary }]}>
            Card {formatCompactPaise(outflows.cardDuePaise)}
          </Text>
        </View>

        <View style={[styles.chip, { backgroundColor: palette.bgSubtle }]}>
          <Repeat color={palette.textSecondary} size={13} strokeWidth={2} />
          <Text style={[styles.chipText, { color: palette.textSecondary }]}>
            Bills {formatCompactPaise(outflows.subscriptionsPaise)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    gap: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  amountText: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  perDayText: {
    fontSize: 14,
    fontWeight: '500',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricBlock: {
    flex: 1,
    gap: 2,
  },
  dividerV: {
    width: 1,
    height: 30,
    marginHorizontal: 12,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
