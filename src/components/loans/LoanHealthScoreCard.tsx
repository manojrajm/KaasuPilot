import React from 'react';
import { Text } from '@/components/ui/Typography';
import { StyleSheet, View } from 'react-native';
import { Lightbulb } from 'lucide-react-native';

import { LoanHealthBreakdown } from '@/domain/loans/loanHealth';
import { useAppTheme } from '@/hooks/useAppTheme';

interface LoanHealthScoreCardProps {
  health: LoanHealthBreakdown;
}

export function LoanHealthScoreCard({ health }: LoanHealthScoreCardProps) {
  const { palette } = useAppTheme();

  const badgeColor =
    health.score >= 75
      ? palette.incomePositive
      : health.score >= 50
      ? palette.cautionAmber
      : palette.alertCrimson;

  const badgeSoft =
    health.score >= 75
      ? palette.incomeSoft
      : health.score >= 50
      ? palette.cautionSoft
      : palette.alertSoft;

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
      <View style={styles.topRow}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Loan health score
        </Text>
        <View style={[styles.tierPill, { backgroundColor: badgeSoft }]}>
          <Text style={[styles.tierText, { color: badgeColor }]}>{health.tier}</Text>
        </View>
      </View>

      <View style={styles.heroRow}>
        <View style={styles.scoreNumberCol}>
          <Text style={[styles.scoreValue, { color: badgeColor }]}>{health.score}</Text>
          <Text style={[styles.scoreMax, { color: palette.textSecondary }]}>/ 100</Text>
        </View>

        <View style={[styles.scoreBarTrack, { backgroundColor: palette.bgSubtle }]}>
          <View
            style={[
              styles.scoreBarFill,
              {
                width: `${health.score}%`,
                backgroundColor: badgeColor,
              },
            ]}
          />
        </View>
      </View>

      <View style={[styles.metricsGrid, { borderTopColor: palette.borderHairline }]}>
        <View style={styles.metricCell}>
          <Text style={[styles.cellLabel, { color: palette.textSecondary }]}>
            EMI-to-income
          </Text>
          <Text
            style={[
              styles.cellValue,
              {
                color:
                  health.dtiPercent <= 35
                    ? palette.incomePositive
                    : palette.cautionAmber,
              },
            ]}>
            {health.dtiPercent}%
          </Text>
          <Text style={[styles.cellSub, { color: palette.textMuted }]}>Ideal ≤ 30%</Text>
        </View>

        <View style={[styles.cellDivider, { backgroundColor: palette.borderHairline }]} />

        <View style={styles.metricCell}>
          <Text style={[styles.cellLabel, { color: palette.textSecondary }]}>
            EMI buffer
          </Text>
          <Text
            style={[
              styles.cellValue,
              {
                color:
                  health.emergencyBufferMonths >= 3
                    ? palette.incomePositive
                    : palette.alertCrimson,
              },
            ]}>
            {health.emergencyBufferMonths}m
          </Text>
          <Text style={[styles.cellSub, { color: palette.textMuted }]}>Liquid cushion</Text>
        </View>

        <View style={[styles.cellDivider, { backgroundColor: palette.borderHairline }]} />

        <View style={styles.metricCell}>
          <Text style={[styles.cellLabel, { color: palette.textSecondary }]}>
            Track record
          </Text>
          <Text style={[styles.cellValue, { color: palette.brandPrimary }]}>
            {health.disciplineScore}/15
          </Text>
          <Text style={[styles.cellSub, { color: palette.textMuted }]}>On-time streak</Text>
        </View>
      </View>

      {health.recommendations.length > 0 ? (
        <View style={[styles.recBox, { backgroundColor: palette.bgSubtle }]}>
          <Lightbulb color={palette.brandPrimary} size={16} strokeWidth={2} />
          <Text style={[styles.recText, { color: palette.textSecondary }]} numberOfLines={2}>
            {health.recommendations[0]}
          </Text>
        </View>
      ) : null}
    </View>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tierPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierText: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scoreNumberCol: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  scoreValue: {
    fontSize: 30,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  scoreMax: {
    fontSize: 13,
    fontWeight: '500',
  },
  scoreBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  cellDivider: {
    width: 1,
    height: 36,
  },
  cellLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  cellValue: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cellSub: {
    fontSize: 11,
  },
  recBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 11,
  },
  recText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
  },
});
