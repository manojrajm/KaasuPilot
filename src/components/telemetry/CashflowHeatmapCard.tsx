import { usePageTurn } from '@/components/ui/Motion';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import React, { useMemo } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, ChevronLeft, ChevronRight, Flame } from 'lucide-react-native';

import { HeatmapDayCell, HeatmapIntensityTier } from '@/domain/budget/cashflowHeatmap';
import { formatCompactPaise, formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCashflowHeatmap } from '@/hooks/useCashflowHeatmap';
import { useCategories } from '@/hooks/useCategories';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CashflowHeatmapCard() {
  const page = usePageTurn();
  const reduced = useReducedMotion();
  const { palette } = useAppTheme();
  const { byId: categoriesById } = useCategories();
  const {
    heatmap,
    selectedDay,
    selectedDayNumber,
    setSelectedDayNumber,
    goToPrevMonth,
    goToNextMonth,
    loading,
  } = useCashflowHeatmap();

  const handleSelectDay = (dayNum: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedDayNumber(dayNum);
  };

  const getCellColors = (tier: HeatmapIntensityTier) => {
    switch (tier) {
      case 'zero':
        return {
          bg: palette.incomeSoft,
          labelColor: palette.incomePositive,
        };
      case 'low':
        return {
          bg: palette.brandSoft,
          labelColor: palette.brandPrimary,
        };
      case 'moderate':
        return {
          bg: palette.cautionSoft,
          labelColor: palette.cautionAmber,
        };
      case 'high':
        return {
          bg: palette.alertSoft,
          labelColor: palette.alertCrimson,
        };
      case 'future':
      default:
        return {
          bg: 'transparent',
          labelColor: palette.textMuted,
        };
    }
  };

  // Build padded 7-column grid rows
  const gridRows = useMemo(() => {
    const cells: (HeatmapDayCell | null)[] = [
      ...Array.from({ length: heatmap.leadingEmptyCells }, () => null),
      ...heatmap.days,
    ];
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const rows: (HeatmapDayCell | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [heatmap.days, heatmap.leadingEmptyCells]);

  const { streaks } = heatmap;
  const streakLabel =
    streaks.currentStreak > 0
      ? `${streaks.currentStreak}-day zero-spend`
      : `${streaks.totalZeroSpendDays} zero-spend days`;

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
      {/* 1. Header & Zero-Spend Streak Pill */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Spending calendar
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Tap any date to inspect cashflow
          </Text>
        </View>

        <View style={[styles.streakPill, { backgroundColor: palette.incomeSoft }]}>
          <Flame color={palette.incomePositive} size={13} strokeWidth={2.2} />
          <Text style={[styles.streakText, { color: palette.incomePositive }]}>
            {streakLabel}
          </Text>
        </View>
      </View>

      {/* 2. Month Switcher */}
      <View style={[styles.monthBar, { backgroundColor: palette.bgSubtle }]}>
        <Pressable onPress={() => { page.turn(-1); goToPrevMonth(); }} style={styles.navBtn} hitSlop={8}>
          <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
        </Pressable>
        <Text style={[styles.monthLabel, { color: palette.textPrimary }]}>
          {heatmap.monthLabel}
        </Text>
        <Pressable onPress={() => { page.turn(1); goToNextMonth(); }} style={styles.navBtn} hitSlop={8}>
          <ChevronRight color={palette.textPrimary} size={16} strokeWidth={2} />
        </Pressable>
      </View>

      {/* 3. Calendar Grid */}
      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="small" color={palette.brandPrimary} />
        </View>
      ) : (
        <Animated.View style={[styles.calendarGrid, page.style]}>
          {/* Weekday Headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((wd) => (
              <Text
                key={wd}
                style={[styles.weekdayText, { color: palette.textMuted }]}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Day Rows */}
          {gridRows.map((row, rowIdx) => (
            <View key={`row_${rowIdx}`} style={styles.weekRow}>
              {row.map((cell, colIdx) => {
                if (!cell) {
                  return <View key={`empty_${rowIdx}_${colIdx}`} style={styles.dayCellSpacer} />;
                }

                const isSelected = cell.dayNumber === selectedDayNumber;
                const colors = getCellColors(cell.intensity);

                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => handleSelectDay(cell.dayNumber)}
                    style={({ pressed }) => [
                      styles.dayCell,
                      {
                        backgroundColor: colors.bg,
                        borderColor: isSelected
                          ? palette.brandPrimary
                          : cell.isToday
                          ? palette.borderStrong
                          : 'transparent',
                      },
                      isSelected && styles.dayCellSelected,
                      isSelected && !reduced && { transform: [{ translateY: -2 }] },
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.dayNumberText,
                        {
                          color: isSelected
                            ? palette.brandPrimary
                            : cell.isFuture
                            ? palette.textMuted
                            : palette.textPrimary,
                          fontWeight: isSelected || cell.isToday ? '700' : '600',
                        },
                      ]}>
                      {cell.dayNumber}
                    </Text>

                    {cell.intensity === 'zero' ? (
                      <Check color={palette.incomePositive} size={11} strokeWidth={2.6} />
                    ) : cell.outflowPaise > 0 ? (
                      <Text
                        style={[styles.cellSpendText, { color: colors.labelColor }]}
                        numberOfLines={1}>
                        {formatCompactPaise(cell.outflowPaise)}
                      </Text>
                    ) : (
                      <View style={styles.cellDotPlaceholder} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Animated.View>
      )}

      {/* 4. Intensity Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <Check color={palette.incomePositive} size={11} strokeWidth={2.5} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>
            No spend ({streaks.totalZeroSpendDays})
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.brandPrimary }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Low</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.cautionAmber }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Moderate</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.alertCrimson }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Peak</Text>
        </View>
      </View>

      {/* 5. Selected Day Breakdown Drawer */}
      {selectedDay ? (
        <View style={[styles.dayInspector, { borderTopColor: palette.borderHairline }]}>
          <View style={styles.inspectorHeader}>
            <View>
              <Text style={[styles.inspectorDate, { color: palette.textPrimary }]}>
                {selectedDay.dayNumber} {heatmap.monthLabel}
                {selectedDay.isToday ? ' (Today)' : ''}
              </Text>
              <Text style={[styles.inspectorSub, { color: palette.textSecondary }]}>
                {selectedDay.transactionCount === 0
                  ? selectedDay.isFuture
                    ? 'Upcoming date'
                    : 'Zero-spend day — streak kept'
                  : `${selectedDay.transactionCount} ${
                      selectedDay.transactionCount === 1 ? 'entry' : 'entries'
                    }`}
              </Text>
            </View>

            <View style={styles.inspectorAmounts}>
              {selectedDay.inflowPaise > 0 ? (
                <Text style={[styles.inspectorAmountText, { color: palette.incomePositive }]}>
                  +{formatPaise(selectedDay.inflowPaise)}
                </Text>
              ) : null}
              <Text style={[styles.inspectorAmountText, { color: palette.textPrimary }]}>
                {selectedDay.outflowPaise > 0
                  ? `-${formatPaise(selectedDay.outflowPaise)}`
                  : '₹0 spent'}
              </Text>
            </View>
          </View>

          {selectedDay.transactions.length > 0 ? (
            <View style={[styles.dayTxList, { backgroundColor: palette.bgSubtle }]}>
              {selectedDay.transactions.map((tx, idx) => {
                const isCredit = tx.direction === 'credit';
                const cat = categoriesById[tx.categoryId];
                const isLast = idx === selectedDay.transactions.length - 1;
                const kind = tx.entryKind ?? 'standard';

                return (
                  <React.Fragment key={tx.id}>
                    <View style={styles.dayTxRow}>
                      <Text style={styles.txEmoji}>{cat?.emoji ?? '•'}</Text>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.txMerchant, { color: palette.textPrimary }]}
                          numberOfLines={1}>
                          {tx.merchant}
                        </Text>
                        <Text style={[styles.txCategory, { color: palette.textSecondary }]}>
                          {kind === 'split_receivable'
                            ? 'Friends split share'
                            : kind === 'split_settlement'
                            ? 'Split repayment'
                            : cat?.name ?? 'Transaction'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.txAmount,
                          {
                            color: isCredit
                              ? palette.incomePositive
                              : kind === 'split_receivable'
                              ? palette.textSecondary
                              : palette.textPrimary,
                          },
                        ]}>
                        {isCredit ? '+' : '-'}
                        {formatPaise(tx.amountPaise)}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.txDivider,
                          { backgroundColor: palette.borderHairline },
                        ]}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '600',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 5,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  loaderBox: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarGrid: {
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 5,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    paddingBottom: 2,
  },
  dayCellSpacer: {
    flex: 1,
    aspectRatio: 0.92,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 0.92,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    paddingHorizontal: 2,
    gap: 2,
  },
  dayCellSelected: {
    borderWidth: 1.5,
  },
  dayNumberText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  cellSpendText: {
    fontSize: 9,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cellDotPlaceholder: {
    height: 11,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  dayInspector: {
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  inspectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inspectorDate: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  inspectorSub: {
    fontSize: 12.5,
  },
  inspectorAmounts: {
    alignItems: 'flex-end',
    gap: 2,
  },
  inspectorAmountText: {
    fontSize: 13.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dayTxList: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  dayTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
  },
  txEmoji: {
    fontSize: 15,
  },
  txMerchant: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  txCategory: {
    fontSize: 11.5,
  },
  txAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  txDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 26,
  },
  pressed: {
    opacity: 0.72,
  },
});
