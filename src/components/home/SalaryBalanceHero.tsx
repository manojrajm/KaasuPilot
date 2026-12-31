import { useDashboardFill, useStatementBalance, useStatementEntrance } from '@/components/home/StatementGate';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { Calendar, ChevronRight, PiggyBank } from 'lucide-react-native';

import { BankCard } from '@/components/cards/BankCard';
import { cardPropsFromAccount } from '@/components/cards/cardProps';
import { formatPaise } from '@/domain/money/format';
import { Paise } from '@/domain/money/paise';
import { Account } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SalaryBalanceHeroProps {
  scrollDistance: SharedValue<number>;
  onPosition: (y: number) => void;
  salaryCard: Account | null;
  userName?: string;
  availablePaise: Paise;
  salaryPaise: Paise;
  totalIncomePaise: Paise;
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
  totalIncomePaise,
  extraIncomePaise,
  spentPaise,
  carriedInPaise,
  usedPercent,
  isOverspent,
  daysToNextSalary,
  savingsPaise,
  nextSalaryDateStr,
  scrollDistance,
  onPosition,
  width = 340,
}: SalaryBalanceHeroProps) {
  const router = useRouter();
  const { palette, experience } = useAppTheme();

  const entrance = useStatementEntrance(0.09, experience.threeVaultEnabled);
  const summaryEntrance = useStatementEntrance(0.175);
  const reduced = useReducedMotion();
  const dimensional = experience.threeVaultEnabled && !reduced;
  const depth = useAnimatedStyle(() => {
    const t = reduced ? 0 : Math.max(0, Math.min(1, scrollDistance.value / 96));
    return {
      transform: [
        { perspective: 1100 },
        { rotateX: (dimensional ? t * 4 : 0) + 'deg' },
        { scale: 1 - t * 0.04 },
      ],
      opacity: 1 - Math.max(0, t * 3 - 2) * 0.35,
    };
  });

  const wing = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : Math.min(12, Math.max(0, scrollDistance.value / 4)) }],
  }));

  const formattedAvailable = formatPaise(useStatementBalance(availablePaise), { showPaise: true });
  const clampedProgress = Math.min(100, Math.max(0, usedPercent));
  const progress = useDashboardFill(clampedProgress, 0.175);
  const isHighSpend = usedPercent > 80;
  const displayName = userName?.trim() || salaryCard?.holderName || 'Personal';

  const progressColor = isOverspent
    ? palette.alertCrimson
    : isHighSpend
    ? palette.cautionAmber
    : palette.brandPrimary;

  return (
    <Animated.View onLayout={(event) => onPosition(event.nativeEvent.layout.y)} style={[styles.container, { width }]}>
      {/* 1. Primary Balance Card */}
      <Animated.View style={entrance}>
        <Animated.View style={depth}>
          {salaryCard ? (
            <BankCard
              {...cardPropsFromAccount(salaryCard)}
              holderName={displayName.toUpperCase()}
              centerLabel="Cycle balance"
              centerValue={formattedAvailable}
              centerValueColor={isOverspent ? '#F87171' : undefined}
              width={width}
              onPress={() => router.push({ pathname: '/cards/[id]', params: { id: salaryCard.id } })}
            />
          ) : (
            <LinearGradient
              colors={['#263F79', '#172D5C', '#101B38']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.balanceCard, { width }]}>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, wing]}>
                <Svg width="100%" height="100%" viewBox="0 0 350 186" preserveAspectRatio="none">
                  <Path d="M-24 165 Q245 142 373 -18 L249 205 Z" fill="#648FFF" opacity={0.10} />
                  <Path d="M-24 165 Q245 142 373 -18 L249 205" stroke="#9DBFFF" strokeWidth={1} opacity={0.42} fill="none" />
                  <Path d="M42 207 Q239 167 373 -18 L292 205" stroke="#D1E3FF" strokeWidth={1} opacity={0.26} fill="none" />
                </Svg>
              </Animated.View>
              <View style={styles.cardHeader}>
                <Text style={[styles.balanceCaption, { color: '#D7E4FF' }]}>Cycle balance</Text>
                <Pressable accessibilityRole="button" onPress={() => router.push('/cards/new')}
                  hitSlop={10} style={({ pressed }) => [styles.linkCardBtn, pressed && styles.pressed]}>
                  <Text style={[styles.linkCardText, { color: '#FFFFFF' }]}>Link card</Text>
                  <ChevronRight color="#FFFFFF" size={14} />
                </Pressable>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit
                style={[styles.heroAmount, { color: isOverspent ? '#FFB7AF' : '#FFFFFF' }]}>
                {formattedAvailable}
              </Text>
              <Text style={[styles.cardSubtitle, { color: '#D7E4FF' }]}>
                {salaryPaise > 0 ? displayName : 'Set your salary in Profile to track this cycle'}
              </Text>
            </LinearGradient>
          )}
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          summaryEntrance,
          styles.summaryCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
          },
        ]}>
        {/* Progress Header */}
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: palette.textPrimary }]}>
            Salary cycle
          </Text>
          {salaryPaise > 0 ? (
            <Text style={[styles.progressPercent, { color: progressColor }]}>
              {isOverspent ? 'Over budget' : Math.round(usedPercent) + '% used'}
            </Text>
          ) : (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push('/profile')}>
              <Text style={[styles.progressPercent, { color: palette.brandPrimary }]}>Set salary</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.metricsStrip}>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Income</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.metricValue, { color: palette.incomePositive }]}>
              {formatPaise(totalIncomePaise, { showPaise: true })}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>Expenses</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.metricValue, { color: palette.textPrimary }]}>
              {formatPaise(spentPaise, { showPaise: true })}
            </Text>
          </View>
        </View>
        {((extraIncomePaise > 0 && salaryPaise > 0) || carriedInPaise > 0) && (
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            {[
              extraIncomePaise > 0 && salaryPaise > 0 && 'Extra income ' + formatPaise(extraIncomePaise, { showPaise: true }),
              carriedInPaise > 0 && 'Carried ' + formatPaise(carriedInPaise, { showPaise: true }),
            ].filter(Boolean).join('  /  ')}
          </Text>
        )}
        <View style={[styles.track, { backgroundColor: palette.bgSubtle }]}>
          <Animated.View style={[styles.fill, { backgroundColor: progressColor }, progress]} />
        </View>

        {/* Next Salary & Savings Footer */}
        <View style={styles.metaFooter}>
          <View style={styles.metaItem}>
            <Calendar color={palette.textSecondary} size={14} strokeWidth={1.9} />
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>
              {salaryPaise > 0 ? 'Next salary in ' : 'Cycle ends in '}
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {daysToNextSalary} {daysToNextSalary === 1 ? 'day' : 'days'}
              </Text>
              {nextSalaryDateStr ? ` (${nextSalaryDateStr})` : ''}
            </Text>
          </View>

          {savingsPaise > 0 ? (
            <View style={[styles.savingsPill, { backgroundColor: palette.incomeSoft }]}>
              <PiggyBank color={palette.incomePositive} size={13} strokeWidth={2} />
              <Text style={[styles.savingsText, { color: palette.incomePositive }]}>
                Saved: {formatPaise(savingsPaise, { showPaise: true })}
              </Text>
            </View>
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    alignItems: 'center',
  },
  balanceCard: {
    minHeight: 184,
    padding: 20,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'space-between',
    gap: 12,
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
    backgroundColor: 'rgba(255,255,255,0.13)',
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
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '700',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  cardSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
  },
  summaryCard: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  metricsStrip: {
    flexDirection: 'row',
    gap: 28,
  },
  metricCell: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metaFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metaItem: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    flexShrink: 1,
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
