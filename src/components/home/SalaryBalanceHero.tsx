import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronRight, PiggyBank, Sparkles } from 'lucide-react-native';

import { BankCard } from '@/components/cards/BankCard';
import { cardPropsFromAccount } from '@/components/cards/cardProps';
import { formatPaise } from '@/domain/money/format';
import { Paise } from '@/domain/money/paise';
import { Account } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SalaryBalanceHeroProps {
  salaryCard: Account | null;
  userName?: string;
  availablePaise: Paise;
  salaryPaise: Paise;
  extraIncomePaise: Paise;
  spentPaise: Paise;
  carriedInPaise: Paise;
  usedPercent: number;
  isOverspent: boolean;
  daysToNextSalary: number;
  savingsPaise: Paise;
  nextSalaryDateStr?: string;
  width?: number;
}

export function SalaryBalanceHero({
  salaryCard,
  userName,
  availablePaise,
  salaryPaise,
  extraIncomePaise,
  spentPaise,
  carriedInPaise,
  usedPercent,
  isOverspent,
  daysToNextSalary,
  savingsPaise,
  nextSalaryDateStr,
  width = 340,
}: SalaryBalanceHeroProps) {
  const router = useRouter();
  const { palette } = useAppTheme();

  const formattedAvailable = formatPaise(availablePaise);
  const clampedProgress = Math.min(100, Math.max(0, usedPercent));
  const isHighSpend = usedPercent > 80;
  const displayName = userName?.trim() || salaryCard?.holderName || 'Personal';

  const progressColor = isOverspent
    ? palette.alertCrimson
    : isHighSpend
    ? palette.cautionAmber
    : palette.brandPrimary;

  return (
    <View style={[styles.container, { width }]}>
      {/* 1. Primary Balance Card */}
      {salaryCard ? (
        <BankCard
          {...cardPropsFromAccount(salaryCard)}
          holderName={displayName.toUpperCase()}
          centerLabel="AVAILABLE BALANCE"
          centerValue={formattedAvailable}
          centerValueColor={isOverspent ? '#F87171' : undefined}
          width={width}
          onPress={() => router.push({ pathname: '/cards/[id]', params: { id: salaryCard.id } })}
        />
      ) : (
        <View
          style={[
            styles.balanceCard,
            {
              width,
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
              shadowColor: palette.shadowColor,
            },
          ]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.balanceCaption, { color: palette.textSecondary }]}>
              Available balance
            </Text>
            <Pressable
              onPress={() => router.push('/cards/new')}
              hitSlop={8}
              style={[styles.linkCardBtn, { backgroundColor: palette.brandSoft }]}>
              <Text style={[styles.linkCardText, { color: palette.brandPrimary }]}>
                Link card
              </Text>
              <ChevronRight color={palette.brandPrimary} size={13} strokeWidth={2.2} />
            </Pressable>
          </View>

          <Text
            style={[
              styles.heroAmount,
              { color: isOverspent ? palette.alertCrimson : palette.textPrimary },
            ]}>
            {formattedAvailable}
          </Text>

          <Text style={[styles.cardSubtitle, { color: palette.textSecondary }]}>
            {salaryPaise > 0
              ? `${displayName} • Current salary cycle`
              : 'Add your monthly salary in Profile to track your cycle'}
          </Text>
        </View>
      )}

      {/* 2. Setup Salary Prompt (if not configured) */}
      {salaryPaise <= 0 ? (
        <Pressable
          onPress={() => router.push('/profile')}
          style={({ pressed }) => [
            styles.setupBanner,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.brandBorder,
            },
            pressed && styles.pressed,
          ]}>
          <View style={[styles.setupIconWrap, { backgroundColor: palette.brandSoft }]}>
            <Sparkles color={palette.brandPrimary} size={18} strokeWidth={2} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.setupTitle, { color: palette.textPrimary }]}>
              Set your monthly salary
            </Text>
            <Text style={[styles.setupSub, { color: palette.textSecondary }]}>
              Track your daily safe spend and salary cycle automatically
            </Text>
          </View>
          <ChevronRight color={palette.textSecondary} size={18} strokeWidth={2} />
        </Pressable>
      ) : null}

      {/* 3. Cycle Budget Summary Card */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
            shadowColor: palette.shadowColor,
          },
        ]}>
        {/* Progress Header */}
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: palette.textSecondary }]}>
            Monthly budget used
          </Text>
          <Text style={[styles.progressPercent, { color: progressColor }]}>
            {isOverspent ? 'Over budget' : `${Math.round(usedPercent)}% used`}
          </Text>
        </View>

        <View style={[styles.track, { backgroundColor: palette.bgSubtle }]}>
          <View
            style={[
              styles.fill,
              { width: `${clampedProgress}%`, backgroundColor: progressColor },
            ]}
          />
        </View>

        {/* Clean Metrics Strip */}
        <View style={[styles.metricsStrip, { borderTopColor: palette.borderHairline }]}>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Salary</Text>
            <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
              {formatPaise(salaryPaise)}
            </Text>
          </View>

          {extraIncomePaise > 0 ? (
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Extra</Text>
              <Text style={[styles.metricValue, { color: palette.incomePositive }]}>
                +{formatPaise(extraIncomePaise)}
              </Text>
            </View>
          ) : null}

          {carriedInPaise > 0 ? (
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Carried</Text>
              <Text style={[styles.metricValue, { color: palette.brandPrimary }]}>
                +{formatPaise(carriedInPaise)}
              </Text>
            </View>
          ) : null}

          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Spent</Text>
            <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
              {formatPaise(spentPaise)}
            </Text>
          </View>
        </View>

        {/* Next Salary & Savings Footer */}
        <View style={[styles.metaFooter, { borderTopColor: palette.borderHairline }]}>
          <View style={styles.metaItem}>
            <Calendar color={palette.textSecondary} size={14} strokeWidth={1.9} />
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>
              Next salary in{' '}
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {daysToNextSalary} days
              </Text>
              {nextSalaryDateStr ? ` (${nextSalaryDateStr})` : ''}
            </Text>
          </View>

          {savingsPaise > 0 ? (
            <View style={[styles.savingsPill, { backgroundColor: palette.incomeSoft }]}>
              <PiggyBank color={palette.incomePositive} size={13} strokeWidth={2} />
              <Text style={[styles.savingsText, { color: palette.incomePositive }]}>
                Saved: {formatPaise(savingsPaise)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    alignItems: 'center',
  },
  balanceCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceCaption: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  linkCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  linkCardText: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  cardSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
  },
  setupBanner: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  setupIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  setupSub: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  summaryCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  metricsStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricCell: {
    flex: 1,
    minWidth: 72,
    gap: 2,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 14.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metaFooter: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12.5,
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  savingsText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.78,
  },
});
