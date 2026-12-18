import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, Car, Check, Coins, CreditCard, Home, Pencil, Zap } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { Loan } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface LoanCardProps {
  loan: Loan;
  onViewSchedule: (loan: Loan) => void;
  onOpenPrepay: (loan: Loan) => void;
  onMarkPaid: (loanId: string) => void;
  onEdit?: (loan: Loan) => void;
}

function renderLoanIcon(type: Loan['type'], color: string) {
  if (type === 'home') return <Home color={color} size={19} strokeWidth={1.9} />;
  if (type === 'auto') return <Car color={color} size={19} strokeWidth={1.9} />;
  if (type === 'gold') return <Coins color={color} size={19} strokeWidth={1.9} />;
  return <CreditCard color={color} size={19} strokeWidth={1.9} />;
}

export function LoanCard({
  loan,
  onViewSchedule,
  onOpenPrepay,
  onMarkPaid,
  onEdit,
}: LoanCardProps) {
  const { palette } = useAppTheme();

  const isPaidOff = loan.balancePaise <= 0 || loan.status === 'closed';
  const progressRatio = Math.min(1, loan.monthsPaid / loan.tenureMonths);
  const progressPercent = Math.round(progressRatio * 100);
  const ratePercent = (loan.annualRateBps / 100).toFixed(2);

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
      {/* Header */}
      <View style={styles.topRow}>
        <View style={styles.topLeft}>
          <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
            {renderLoanIcon(loan.type, palette.textPrimary)}
          </View>
          <View style={styles.metaBox}>
            <Text style={[styles.loanName, { color: palette.textPrimary }]} numberOfLines={1}>
              {loan.name}
            </Text>
            <Text style={[styles.lenderText, { color: palette.textSecondary }]}>
              {loan.lender} • Due {loan.dueDayOfMonth}th
            </Text>
          </View>
        </View>

        <View style={styles.topRight}>
          <View style={[styles.rateBadge, { backgroundColor: palette.bgSubtle }]}>
            <Text style={[styles.rateBadgeText, { color: palette.textSecondary }]}>
              {ratePercent}% p.a.
            </Text>
          </View>
          {onEdit ? (
            <Pressable
              onPress={() => onEdit(loan)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.editPill,
                { backgroundColor: palette.bgSubtle },
                pressed && styles.pressed,
              ]}>
              <Pencil color={palette.textSecondary} size={14} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Metrics */}
      <View style={[styles.metricsRow, { borderTopColor: palette.borderHairline }]}>
        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Remaining balance
          </Text>
          <Text
            style={[
              styles.metricValue,
              { color: isPaidOff ? palette.incomePositive : palette.textPrimary },
            ]}>
            {isPaidOff ? 'Paid off' : formatPaise(loan.balancePaise)}
          </Text>
        </View>

        <View style={[styles.metricDivider, { backgroundColor: palette.borderHairline }]} />

        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            Monthly EMI
          </Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {formatPaise(loan.emiPaise)}
          </Text>
        </View>
      </View>

      {/* Tenure Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressLabelRow}>
          <Text style={[styles.progressText, { color: palette.textSecondary }]}>
            {loan.monthsPaid} of {loan.tenureMonths} months paid
          </Text>
          <Text style={[styles.progressPercentText, { color: palette.textPrimary }]}>
            {progressPercent}%
          </Text>
        </View>
        <View style={[styles.progressBarTrack, { backgroundColor: palette.bgSubtle }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${progressPercent}%`,
                backgroundColor: isPaidOff ? palette.incomePositive : palette.brandPrimary,
              },
            ]}
          />
        </View>
      </View>

      {/* Prepayments Badge */}
      {loan.prepaymentsPaise && loan.prepaymentsPaise > 0 ? (
        <View style={[styles.prepayRow, { backgroundColor: palette.incomeSoft }]}>
          <Zap color={palette.incomePositive} size={14} strokeWidth={2} />
          <Text style={[styles.prepayText, { color: palette.incomePositive }]}>
            Extra prepaid: {formatPaise(loan.prepaymentsPaise)}
          </Text>
        </View>
      ) : null}

      {/* Actions */}
      <View style={[styles.actionsRow, { borderTopColor: palette.borderHairline }]}>
        <Pressable
          onPress={() => onViewSchedule(loan)}
          style={({ pressed }) => [
            styles.secondaryBtn,
            { backgroundColor: palette.bgSubtle },
            pressed && styles.pressed,
          ]}>
          <Calendar color={palette.textPrimary} size={14} strokeWidth={2} />
          <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
            Schedule
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onOpenPrepay(loan)}
          style={({ pressed }) => [
            styles.secondaryBtn,
            { backgroundColor: palette.bgSubtle },
            pressed && styles.pressed,
          ]}>
          <Zap color={palette.brandPrimary} size={14} strokeWidth={2} />
          <Text style={[styles.secondaryBtnText, { color: palette.brandPrimary }]}>
            Prepay
          </Text>
        </Pressable>

        <Pressable
          disabled={isPaidOff}
          onPress={() => onMarkPaid(loan.id)}
          style={({ pressed }) => [
            styles.payBtn,
            {
              backgroundColor: isPaidOff ? palette.bgSubtle : palette.brandPrimary,
            },
            pressed && !isPaidOff && styles.pressed,
          ]}>
          <Check
            color={isPaidOff ? palette.incomePositive : '#FFFFFF'}
            size={14}
            strokeWidth={2.4}
          />
          <Text
            style={[
              styles.payBtnText,
              { color: isPaidOff ? palette.incomePositive : '#FFFFFF' },
            ]}>
            {isPaidOff ? 'Closed' : 'Mark paid'}
          </Text>
        </Pressable>
      </View>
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
    gap: 8,
  },
  topLeft: {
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
  metaBox: {
    flex: 1,
    gap: 2,
  },
  loanName: {
    fontSize: 15,
    fontWeight: '600',
  },
  lenderText: {
    fontSize: 12.5,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rateBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  editPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricCol: {
    flex: 1,
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 30,
    marginHorizontal: 12,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressContainer: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 12.5,
  },
  progressPercentText: {
    fontSize: 12.5,
    fontWeight: '600',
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
  prepayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  prepayText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  payBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  payBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
