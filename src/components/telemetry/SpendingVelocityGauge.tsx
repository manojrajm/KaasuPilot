import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';

import { SpendingVelocityTelemetry } from '@/domain/budget/spendingVelocity';
import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SpendingVelocityGaugeProps {
  telemetry: SpendingVelocityTelemetry;
  onPressDetails?: () => void;
}

export function SpendingVelocityGauge({ telemetry, onPressDetails }: SpendingVelocityGaugeProps) {
  const { palette } = useAppTheme();

  const paceLabel =
    telemetry.pace === 'optimal'
      ? 'Great pace'
      : telemetry.pace === 'normal'
      ? 'On track'
      : telemetry.pace === 'accelerated'
      ? 'Spending faster'
      : 'Tight budget';

  const paceColor =
    telemetry.pace === 'optimal' || telemetry.pace === 'normal'
      ? palette.incomePositive
      : telemetry.pace === 'accelerated'
      ? palette.cautionAmber
      : palette.alertCrimson;

  const paceSoft =
    telemetry.pace === 'optimal' || telemetry.pace === 'normal'
      ? palette.incomeSoft
      : telemetry.pace === 'accelerated'
      ? palette.cautionSoft
      : palette.alertSoft;

  return (
    <Pressable
      onPress={onPressDetails}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
          shadowColor: palette.shadowColor,
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          Daily spending pace
        </Text>
        <View style={[styles.pacePill, { backgroundColor: paceSoft }]}>
          <Text style={[styles.pacePillText, { color: paceColor }]}>{paceLabel}</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricBlock}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Daily average
          </Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {formatPaise(telemetry.dailyBurnRatePaise)}
            <Text style={[styles.perDaySub, { color: palette.textSecondary }]}> / day</Text>
          </Text>
        </View>

        <View style={[styles.dividerV, { backgroundColor: palette.borderHairline }]} />

        <View style={styles.metricBlock}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Safe daily target
          </Text>
          <Text style={[styles.metricValue, { color: palette.brandPrimary }]}>
            {formatPaise(telemetry.dailySafeTargetPaise)}
            <Text style={[styles.perDaySub, { color: palette.textSecondary }]}> / day</Text>
          </Text>
        </View>
      </View>

      <View style={styles.trackContainer}>
        <View style={styles.trackHeader}>
          <Text style={[styles.trackTextLeft, { color: palette.textSecondary }]}>
            Day {telemetry.daysElapsed} • {telemetry.daysRemaining} days left
          </Text>
          <Text style={[styles.trackTextRight, { color: palette.textSecondary }]}>
            {telemetry.cycleProgressPercent}% through cycle
          </Text>
        </View>

        <View style={[styles.trackBar, { backgroundColor: palette.bgSubtle }]}>
          <View
            style={[
              styles.trackFill,
              { width: `${telemetry.cycleProgressPercent}%`, backgroundColor: paceColor },
            ]}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  pacePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pacePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricBlock: {
    flex: 1,
    gap: 3,
  },
  dividerV: {
    width: 1,
    height: 34,
    marginHorizontal: 14,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  perDaySub: {
    fontSize: 12,
    fontWeight: '500',
  },
  trackContainer: {
    gap: 6,
  },
  trackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackTextLeft: {
    fontSize: 12,
    fontWeight: '500',
  },
  trackTextRight: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  trackBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
  },
});
