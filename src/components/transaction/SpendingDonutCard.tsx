import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { DEFAULT_CATEGORIES } from '@/data/seed/defaultCategories';
import { formatCompactPaise, formatPaise } from '@/domain/money/format';
import { Transaction } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCategories } from '@/hooks/useCategories';

interface SpendingDonutCardProps {
  transactions: Transaction[];
  selectedCategoryId?: string;
  onSelectCategory?: (categoryId?: string) => void;
  periodLabel?: string;
  mode?: 'debit' | 'credit';
  onToggleMode?: (mode: 'debit' | 'credit') => void;
}

interface SegmentItem {
  id: string;
  name: string;
  emoji: string;
  amountPaise: number;
  percentage: number;
  color: string;
  strokeDashoffset: number;
  strokeDasharray: string;
}

const CHART_PALETTE = [
  '#0F766E', // Deep Teal
  '#D97706', // Warm Amber
  '#4F46E5', // Indigo
  '#059669', // Emerald
  '#6B7280', // Slate Grey
];

const SVG_SIZE = 134;
const STROKE_WIDTH = 18;
const RADIUS = (SVG_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function SpendingDonutCard({
  transactions,
  selectedCategoryId,
  onSelectCategory,
  periodLabel = 'This period',
  mode = 'debit',
  onToggleMode,
}: SpendingDonutCardProps) {
  const { palette } = useAppTheme();
  const { allCategories } = useCategories();

  const [sweepAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.95));
  const [fadeAnim] = useState(() => new Animated.Value(0));

  const targetTxns = useMemo(
    () =>
      transactions.filter(
        (t) => t.direction === mode && (t.entryKind ?? 'standard') === 'standard'
      ),
    [transactions, mode]
  );

  const { totalPaise, segments } = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    let total = 0;

    targetTxns.forEach((tx) => {
      categoryTotals[tx.categoryId] = (categoryTotals[tx.categoryId] || 0) + tx.amountPaise;
      total += tx.amountPaise;
    });

    if (total === 0) {
      return { totalPaise: 0, segments: [] };
    }

    const categoriesMap = new Map([
      ...DEFAULT_CATEGORIES.map((c) => [c.id, c] as const),
      ...allCategories.map((c) => [c.id, c] as const),
    ]);

    const sorted = Object.entries(categoryTotals)
      .map(([catId, amount]) => ({
        catId,
        amount,
        percentage: Math.round((amount / total) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);

    const top4 = sorted.slice(0, 4);
    const rest = sorted.slice(4);

    const itemsToRender: {
      id: string;
      name: string;
      emoji: string;
      amountPaise: number;
      percentage: number;
      color: string;
    }[] = [];

    top4.forEach((item, index) => {
      const cat = categoriesMap.get(item.catId);
      itemsToRender.push({
        id: item.catId,
        name: cat?.name || 'General',
        emoji: cat?.emoji || '•',
        amountPaise: item.amount,
        percentage: item.percentage,
        color: CHART_PALETTE[index % CHART_PALETTE.length],
      });
    });

    if (rest.length > 0) {
      const otherAmount = rest.reduce((sum, r) => sum + r.amount, 0);
      const otherPercent = Math.max(1, Math.round((otherAmount / total) * 100));
      itemsToRender.push({
        id: 'cat_other_group',
        name: 'Other',
        emoji: '•',
        amountPaise: otherAmount,
        percentage: otherPercent,
        color: CHART_PALETTE[4],
      });
    }

    let currentOffset = 0;
    const computedSegments: SegmentItem[] = itemsToRender.map((item) => {
      const segmentLength = (item.percentage / 100) * CIRCUMFERENCE;
      const strokeDashoffset = -currentOffset;
      currentOffset += segmentLength;

      return {
        ...item,
        strokeDashoffset,
        strokeDasharray: `${segmentLength} ${CIRCUMFERENCE - segmentLength}`,
      };
    });

    return { totalPaise: total, segments: computedSegments };
  }, [targetTxns, allCategories]);

  useEffect(() => {
    sweepAnim.setValue(0);
    scaleAnim.setValue(0.95);
    fadeAnim.setValue(0);

    Animated.parallel([
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [mode, targetTxns.length, sweepAnim, scaleAnim, fadeAnim]);

  const rotationInterpolate = sweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-90deg', '0deg'],
  });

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
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {mode === 'debit' ? 'Where your money went' : 'Where your income came from'}
          </Text>
          <Text style={[styles.periodText, { color: palette.textSecondary }]}>
            {periodLabel}
          </Text>
        </View>

        {onToggleMode ? (
          <View style={[styles.modeToggle, { backgroundColor: palette.bgSubtle }]}>
            <Pressable
              onPress={() => onToggleMode('debit')}
              style={[
                styles.modeBtn,
                mode === 'debit' && { backgroundColor: palette.bgSurface },
              ]}>
              <Text
                style={[
                  styles.modeBtnText,
                  { color: mode === 'debit' ? palette.textPrimary : palette.textSecondary },
                  mode === 'debit' && styles.modeBtnTextActive,
                ]}>
                Spent
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onToggleMode('credit')}
              style={[
                styles.modeBtn,
                mode === 'credit' && { backgroundColor: palette.bgSurface },
              ]}>
              <Text
                style={[
                  styles.modeBtnText,
                  { color: mode === 'credit' ? palette.incomePositive : palette.textSecondary },
                  mode === 'credit' && styles.modeBtnTextActive,
                ]}>
                Income
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Donut + Legend */}
      <View style={styles.contentRow}>
        <View style={styles.donutContainer}>
          {totalPaise > 0 ? (
            <Animated.View
              style={{
                width: SVG_SIZE,
                height: SVG_SIZE,
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }, { rotate: rotationInterpolate }],
              }}>
              <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}>
                <G rotation="-90" origin={`${SVG_SIZE / 2}, ${SVG_SIZE / 2}`}>
                  <Circle
                    cx={SVG_SIZE / 2}
                    cy={SVG_SIZE / 2}
                    r={RADIUS}
                    stroke={palette.bgSubtle}
                    strokeWidth={STROKE_WIDTH}
                    fill="none"
                  />

                  {segments.map((seg) => {
                    const isSelected = selectedCategoryId === seg.id;
                    return (
                      <Circle
                        key={seg.id}
                        cx={SVG_SIZE / 2}
                        cy={SVG_SIZE / 2}
                        r={RADIUS}
                        stroke={seg.color}
                        strokeWidth={isSelected ? STROKE_WIDTH + 3 : STROKE_WIDTH}
                        strokeDasharray={seg.strokeDasharray}
                        strokeDashoffset={seg.strokeDashoffset}
                        strokeLinecap="round"
                        fill="none"
                        opacity={!selectedCategoryId || isSelected ? 1 : 0.35}
                      />
                    );
                  })}
                </G>
              </Svg>
            </Animated.View>
          ) : (
            <View style={{ width: SVG_SIZE, height: SVG_SIZE }}>
              <Svg width={SVG_SIZE} height={SVG_SIZE} viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}>
                <Circle
                  cx={SVG_SIZE / 2}
                  cy={SVG_SIZE / 2}
                  r={RADIUS}
                  stroke={palette.borderHairline}
                  strokeWidth={STROKE_WIDTH}
                  strokeDasharray="6 6"
                  fill="none"
                />
              </Svg>
            </View>
          )}

          <View style={styles.donutCenter}>
            <Text style={[styles.centerLabel, { color: palette.textSecondary }]}>Total</Text>
            <Text
              style={[styles.centerAmount, { color: palette.textPrimary }]}
              numberOfLines={1}>
              {formatCompactPaise(totalPaise)}
            </Text>
          </View>
        </View>

        <View style={styles.legendContainer}>
          {segments.length > 0 ? (
            segments.map((seg) => {
              const isSelected = selectedCategoryId === seg.id;

              return (
                <Pressable
                  key={seg.id}
                  onPress={() => {
                    if (onSelectCategory) {
                      onSelectCategory(isSelected ? undefined : seg.id);
                    }
                  }}
                  style={[
                    styles.legendRow,
                    isSelected && { backgroundColor: palette.bgSubtle },
                  ]}>
                  <View style={[styles.colorDot, { backgroundColor: seg.color }]} />
                  <Text
                    style={[styles.categoryName, { color: palette.textPrimary }]}
                    numberOfLines={1}>
                    {seg.name}
                  </Text>
                  <View style={styles.legendRight}>
                    <Text style={[styles.percentageText, { color: palette.textSecondary }]}>
                      {seg.percentage}%
                    </Text>
                    <Text style={[styles.amountSub, { color: palette.textPrimary }]}>
                      {formatPaise(seg.amountPaise)}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          ) : (
            <View style={styles.emptyLegendBox}>
              <Text style={[styles.emptyLegendText, { color: palette.textSecondary }]}>
                No entries in this period
              </Text>
            </View>
          )}
        </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  periodText: {
    fontSize: 12.5,
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '500',
  },
  modeBtnTextActive: {
    fontWeight: '600',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  donutContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  centerAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  legendContainer: {
    flex: 1,
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 8,
    gap: 7,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  legendRight: {
    alignItems: 'flex-end',
  },
  percentageText: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  amountSub: {
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  emptyLegendBox: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyLegendText: {
    fontSize: 13,
  },
});
