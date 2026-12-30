import React, { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, PieChart } from 'lucide-react-native';

import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useFinancialAnalytics } from '@/hooks/useFinancialAnalytics';
import { AnnualTrajectoryMatrix } from '@/components/telemetry/AnnualTrajectoryMatrix';
import { CashflowHeatmapCard } from '@/components/telemetry/CashflowHeatmapCard';

export default function AnalyticsExploreScreen() {
  const router = useRouter();
  const safeAreaInsets = useSafeAreaInsets();
  const { palette } = useAppTheme();

  const {
    monthLabel,
    totalIncomePaise,
    totalExpensePaise,
    netSurplusPaise,
    savingsRatePercent,
    categoryBreakdown,
    envelope,
    insights,
    goToPrevMonth,
    goToNextMonth,
  } = useFinancialAnalytics();

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(12));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const isSurplusPositive = netSurplusPaise >= 0;
  const expensePercentageOfIncome =
    totalIncomePaise > 0
      ? Math.min(100, Math.round((totalExpensePaise / totalIncomePaise) * 100))
      : 100;

  return (
    <View style={[styles.screenContainer, { backgroundColor: palette.bgCanvas }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(safeAreaInsets.top, Spacing.three),
            paddingBottom: safeAreaInsets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
        showsVerticalScrollIndicator={true}
        bounces={true}>
        <Animated.View
          style={[
            styles.contentWrapper,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}>
          {/* 1. Header */}
          <View style={styles.headerBar}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
                Monthly insights
              </Text>
              <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
                Income, spending, and budget guide
              </Text>
            </View>

            <Pressable
              onPress={() => router.push('/')}
              style={[
                styles.backBtn,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
              ]}
              hitSlop={8}>
              <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
              <Text style={[styles.backBtnText, { color: palette.textPrimary }]}>Home</Text>
            </Pressable>
          </View>

          {/* 2. Month Switcher */}
          <View
            style={[
              styles.monthSelectorBar,
              {
                backgroundColor: palette.bgSurface,
                borderColor: palette.borderHairline,
              },
            ]}>
            <Pressable
              onPress={goToPrevMonth}
              style={[styles.monthNavBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
            </Pressable>

            <Text style={[styles.monthLabelText, { color: palette.textPrimary }]}>
              {monthLabel}
            </Text>

            <Pressable
              onPress={goToNextMonth}
              style={[styles.monthNavBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <ChevronRight color={palette.textPrimary} size={16} strokeWidth={2} />
            </Pressable>
          </View>

          {/* 3. Monthly Cash Flow Summary */}
          <View
            style={[
              styles.cashFlowCard,
              {
                backgroundColor: palette.bgSurface,
                borderColor: palette.borderHairline,
                shadowColor: palette.shadowColor,
              },
            ]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Money in vs out
              </Text>
              <View
                style={[
                  styles.surplusBadge,
                  {
                    backgroundColor: isSurplusPositive
                      ? palette.incomeSoft
                      : palette.alertSoft,
                  },
                ]}>
                <Text
                  style={[
                    styles.surplusBadgeText,
                    {
                      color: isSurplusPositive
                        ? palette.incomePositive
                        : palette.alertCrimson,
                    },
                  ]}>
                  {isSurplusPositive ? `${savingsRatePercent}% saved` : 'Over income'}
                </Text>
              </View>
            </View>

            <View style={styles.numbersGrid}>
              <View style={styles.numberCol}>
                <Text style={[styles.numberLabel, { color: palette.textSecondary }]}>
                  Income
                </Text>
                <Text style={[styles.numberValue, { color: palette.incomePositive }]}>
                  +{formatPaise(totalIncomePaise)}
                </Text>
              </View>

              <View style={styles.numberCol}>
                <Text style={[styles.numberLabel, { color: palette.textSecondary }]}>
                  Spent
                </Text>
                <Text style={[styles.numberValue, { color: palette.textPrimary }]}>
                  -{formatPaise(totalExpensePaise)}
                </Text>
              </View>

              <View style={styles.numberCol}>
                <Text style={[styles.numberLabel, { color: palette.textSecondary }]}>
                  Net left
                </Text>
                <Text
                  style={[
                    styles.numberValue,
                    {
                      color: isSurplusPositive
                        ? palette.brandPrimary
                        : palette.alertCrimson,
                    },
                  ]}>
                  {isSurplusPositive ? '+' : '-'}
                  {formatPaise(Math.abs(netSurplusPaise))}
                </Text>
              </View>
            </View>

            <View style={[styles.flowBarContainer, { backgroundColor: palette.bgSubtle }]}>
              <View
                style={[
                  styles.flowBarSpent,
                  {
                    width: `${expensePercentageOfIncome}%`,
                    backgroundColor:
                      expensePercentageOfIncome > 90
                        ? palette.alertCrimson
                        : palette.brandPrimary,
                  },
                ]}
              />
            </View>
            <View style={styles.flowBarLabels}>
              <Text style={[styles.flowBarSubText, { color: palette.textSecondary }]}>
                Spent: {expensePercentageOfIncome}% of income
              </Text>
              <Text style={[styles.flowBarSubText, { color: palette.textSecondary }]}>
                Kept: {Math.max(0, 100 - expensePercentageOfIncome)}%
              </Text>
            </View>
          </View>

          {/* 4. MNC-Grade Clean Trajectory Graph */}
          <AnnualTrajectoryMatrix />

          {/* 4B. Fold-Style Cashflow Calendar Heatmap & Zero-Spend Streaks */}
          <CashflowHeatmapCard />

          {/* 5. 50 / 30 / 20 Budget Guide */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: palette.textPrimary }]}>
              50 / 30 / 20 budget guide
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
              {[
                { key: 'needs', data: envelope.needs, barColor: palette.brandPrimary, label: 'Spent' },
                { key: 'wants', data: envelope.wants, barColor: palette.cautionAmber, label: 'Spent' },
                { key: 'savings', data: envelope.savings, barColor: palette.incomePositive, label: 'Saved' },
              ].map((row, idx) => (
                <React.Fragment key={row.key}>
                  <View style={styles.envelopeRow}>
                    <View style={styles.envelopeHeader}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.envelopeTitle, { color: palette.textPrimary }]}>
                          {row.data.title}
                        </Text>
                        <Text style={[styles.envelopeSub, { color: palette.textSecondary }]}>
                          {row.data.subtitle}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.envelopePercent,
                          {
                            color:
                              row.key !== 'savings' && row.data.isOverBudget
                                ? palette.alertCrimson
                                : row.barColor,
                          },
                        ]}>
                        {row.data.percentUsed}%
                      </Text>
                    </View>

                    <View style={[styles.progressBarBg, { backgroundColor: palette.bgSubtle }]}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${Math.min(100, row.data.percentUsed)}%`,
                            backgroundColor:
                              row.key !== 'savings' && row.data.isOverBudget
                                ? palette.alertCrimson
                                : row.barColor,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.envelopeFooter}>
                      <Text style={[styles.envelopeMeta, { color: palette.textSecondary }]}>
                        {row.label}: {formatPaise(row.data.actualPaise)}
                      </Text>
                      <Text style={[styles.envelopeMeta, { color: palette.textSecondary }]}>
                        Target: {formatPaise(row.data.targetPaise)}
                      </Text>
                    </View>
                  </View>

                  {idx < 2 ? (
                    <View
                      style={[
                        styles.rowDivider,
                        { backgroundColor: palette.borderHairline },
                      ]}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* 6. Top Spending Categories */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: palette.textPrimary }]}>
              Spending by category
            </Text>

            {categoryBreakdown.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}>
                <PieChart color={palette.textSecondary} size={24} strokeWidth={1.75} />
                <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                  No spending recorded
                </Text>
                <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
                  No expenses found for {monthLabel}.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.groupedCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}>
                {categoryBreakdown.map((item, idx) => (
                  <React.Fragment key={item.category.id}>
                    <View style={styles.categoryRow}>
                      <View style={styles.categoryTop}>
                        <View style={styles.categoryMeta}>
                          <View
                            style={[
                              styles.catEmojiBox,
                              { backgroundColor: palette.bgSubtle },
                            ]}>
                            <Text style={styles.categoryEmoji}>{item.category.emoji}</Text>
                          </View>
                          <View>
                            <Text style={[styles.categoryName, { color: palette.textPrimary }]}>
                              {item.category.name}
                            </Text>
                            <Text style={[styles.categoryCount, { color: palette.textSecondary }]}>
                              {item.transactionCount}{' '}
                              {item.transactionCount === 1 ? 'entry' : 'entries'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.categoryAmountCol}>
                          <Text style={[styles.categoryAmount, { color: palette.textPrimary }]}>
                            {formatPaise(item.amountPaise)}
                          </Text>
                          <Text style={[styles.categoryPercent, { color: palette.textSecondary }]}>
                            {item.percentage}%
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.catBarBg, { backgroundColor: palette.bgSubtle }]}>
                        <View
                          style={[
                            styles.catBarFill,
                            {
                              width: `${Math.min(100, item.percentage)}%`,
                              backgroundColor: item.category.color || palette.brandPrimary,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    {idx < categoryBreakdown.length - 1 ? (
                      <View
                        style={[
                          styles.rowDivider,
                          { backgroundColor: palette.borderHairline },
                        ]}
                      />
                    ) : null}
                  </React.Fragment>
                ))}
              </View>
            )}
          </View>

          {/* 7. Helpful Tips & Highlights */}
          {insights.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionHeading, { color: palette.textPrimary }]}>
                Helpful takeaways
              </Text>

              {insights.map((ins) => (
                <View
                  key={ins.id}
                  style={[
                    styles.insightCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderHairline,
                    },
                  ]}>
                  <View style={styles.insightHeader}>
                    <Text style={[styles.insightTitle, { color: palette.textPrimary }]}>
                      {ins.title}
                    </Text>
                    <View style={[styles.insightBadge, { backgroundColor: palette.bgSubtle }]}>
                      <Text style={[styles.insightBadgeText, { color: palette.textSecondary }]}>
                        {ins.badge}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.insightMsgTamil, { color: palette.textPrimary }]}>
                    {ins.messageTamil}
                  </Text>
                  <Text style={[styles.insightMsgEnglish, { color: palette.textSecondary }]}>
                    {ins.messageEnglish}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 16,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerSub: {
    fontSize: 13,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  monthSelectorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  cashFlowCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  surplusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  surplusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  numbersGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  numberCol: {
    flex: 1,
    gap: 2,
  },
  numberLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  numberValue: {
    fontSize: 15.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  flowBarContainer: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  flowBarSpent: {
    height: '100%',
    borderRadius: 4,
  },
  flowBarLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flowBarSubText: {
    fontSize: 12,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 2,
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
  envelopeRow: {
    padding: 16,
    gap: 8,
  },
  envelopeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  envelopeTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  envelopeSub: {
    fontSize: 12.5,
  },
  envelopePercent: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  envelopeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  envelopeMeta: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
  },
  categoryRow: {
    padding: 14,
    gap: 10,
  },
  categoryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catEmojiBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: {
    fontSize: 16,
  },
  categoryName: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  categoryCount: {
    fontSize: 12,
  },
  categoryAmountCol: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 14.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  categoryPercent: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  catBarBg: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  catBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  insightCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  insightTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    flex: 1,
  },
  insightBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  insightBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  insightMsgTamil: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  insightMsgEnglish: {
    fontSize: 13,
    lineHeight: 18,
  },
});
