import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronRight, Landmark } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { NextEmiInfo } from '@/hooks/useHomeDashboard';
import { useAppTheme } from '@/hooks/useAppTheme';

interface LoanCockpitCardProps {
  nextEmi: NextEmiInfo;
  onPayEmi: () => void;
  onViewLoanDetail?: () => void;
  onViewLoanHealth?: () => void;
}

export function LoanCockpitCard({
  nextEmi,
  onPayEmi,
  onViewLoanDetail,
  onViewLoanHealth,
}: LoanCockpitCardProps) {
  const { palette } = useAppTheme();

  const progressPercent = Math.min(
    100,
    Math.round((nextEmi.monthsPaid / Math.max(1, nextEmi.totalMonths)) * 100)
  );

  const healthLabel =
    nextEmi.healthScore >= 80
      ? 'Great'
      : nextEmi.healthScore >= 65
      ? 'Good'
      : nextEmi.healthScore >= 45
      ? 'Fair'
      : 'High';

  return (
    <View
      style={[
        styles.cardContainer,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderHairline,
          shadowColor: palette.shadowColor,
        },
      ]}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
          Upcoming EMI
        </Text>

        <Pressable
          onPress={onViewLoanHealth}
          style={[styles.healthPill, { backgroundColor: palette.brandSoft }]}>
          <Text style={[styles.healthPillText, { color: palette.brandPrimary }]}>
            Loan health: {healthLabel} ({nextEmi.healthScore}/100)
          </Text>
          <ChevronRight color={palette.brandPrimary} size={13} strokeWidth={2.2} />
        </Pressable>
      </View>

      {/* Loan Summary Row */}
      <Pressable onPress={onViewLoanDetail} style={styles.loanInfoRow}>
        <View style={styles.loanMetaLeft}>
          <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
            <Landmark color={palette.textPrimary} size={19} strokeWidth={1.85} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.loanNameText, { color: palette.textPrimary }]} numberOfLines={1}>
              {nextEmi.loanName}
            </Text>
            <Text style={[styles.lenderText, { color: palette.textSecondary }]} numberOfLines={1}>
              {nextEmi.lender} • Auto-debit
            </Text>
          </View>
        </View>

        <View style={styles.loanAmountRight}>
          <Text style={[styles.emiAmount, { color: palette.textPrimary }]}>
            {formatPaise(nextEmi.emiPaise)}
          </Text>
          <View
            style={[
              styles.dueBadge,
              {
                backgroundColor: nextEmi.isPaid ? palette.incomeSoft : palette.cautionSoft,
              },
            ]}>
            <Text
              style={[
                styles.dueBadgeText,
                {
                  color: nextEmi.isPaid ? palette.incomePositive : palette.cautionAmber,
                },
              ]}>
              {nextEmi.isPaid
                ? 'Paid'
                : `Due ${nextEmi.dueDate} (${nextEmi.daysRemaining}d)`}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Tenure Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressLabelsRow}>
          <Text style={[styles.progressLabelText, { color: palette.textSecondary }]}>
            {nextEmi.monthsPaid} of {nextEmi.totalMonths} EMIs paid
          </Text>
          <Text style={[styles.progressPercentageText, { color: palette.textPrimary }]}>
            {progressPercent}%
          </Text>
        </View>
        <View style={[styles.progressBarTrack, { backgroundColor: palette.bgSubtle }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${progressPercent}%`, backgroundColor: palette.brandPrimary },
            ]}
          />
        </View>
      </View>

      {/* Actions */}
      <View style={[styles.actionsFooter, { borderTopColor: palette.borderHairline }]}>
        <Pressable onPress={onViewLoanDetail} hitSlop={8}>
          <Text style={[styles.secondaryActionText, { color: palette.brandPrimary }]}>
            Schedule & prepay ›
          </Text>
        </Pressable>

        <Pressable
          disabled={nextEmi.isPaid}
          onPress={onPayEmi}
          style={({ pressed }) => [
            styles.payButton,
            {
              backgroundColor: nextEmi.isPaid ? palette.bgSubtle : palette.brandPrimary,
            },
            pressed && !nextEmi.isPaid && styles.pressed,
          ]}>
          {nextEmi.isPaid ? (
            <Check color={palette.incomePositive} size={14} strokeWidth={2.5} />
          ) : null}
          <Text
            style={[
              styles.payButtonText,
              { color: nextEmi.isPaid ? palette.incomePositive : palette.textInverse },
            ]}>
            {nextEmi.isPaid ? 'Paid' : 'Mark paid'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  healthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  healthPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loanInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  loanMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loanNameText: {
    fontSize: 15,
    fontWeight: '600',
  },
  lenderText: {
    fontSize: 12.5,
  },
  loanAmountRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  emiAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dueBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  progressContainer: {
    gap: 6,
  },
  progressLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabelText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  progressPercentageText: {
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  actionsFooter: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  secondaryActionText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  payButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
