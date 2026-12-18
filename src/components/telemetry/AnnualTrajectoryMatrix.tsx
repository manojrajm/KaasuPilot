import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  GestureResponderEvent,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import {
  computeTrajectoryPoints,
  pointsToAreaSplinePath,
  pointsToCatmullRomSpline,
} from '@/utils/splineMath';
import { formatCompactPaise, formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAnnualTrajectory } from '@/hooks/useAnnualTrajectory';
import {
  AnnualTrajectoryMonth,
  DailyTrajectoryPoint,
} from '@/data/repositories/trajectoryRepo';

const CHART_HEIGHT = 224;
const PADDING = { top: 22, bottom: 20, horizontal: 16 };

export function AnnualTrajectoryMatrix() {
  const { palette } = useAppTheme();
  const {
    granularity,
    year,
    setYear,
    selectedMonthNumber,
    goToPrevMonth,
    goToNextMonth,
    drillDownToMonth,
    backToAnnual,
    timeframe,
    setTimeframe,
    availableYears,
    isolatedLine,
    toggleLineIsolation,
    annualData,
    dailyData,
    loading,
  } = useAnnualTrajectory();

  const [chartWidth, setChartWidth] = useState<number>(340);

  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(() => {
    const m = new Date().getMonth();
    return Math.min(Math.max(0, m), 11);
  });

  const [activeDayIndex, setActiveDayIndex] = useState<number>(() => {
    const today = new Date().getDate();
    return Math.max(0, today - 1);
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== chartWidth) {
      setChartWidth(w);
    }
  };

  const isAnnual = granularity === 'annual';

  // Annual series
  const months = useMemo(() => annualData?.months ?? [], [annualData?.months]);
  const annualTotals = annualData?.totals;

  const annualInflowSeries = useMemo(() => months.map((m) => m.inflowPaise), [months]);
  const annualOutflowSeries = useMemo(() => months.map((m) => m.outflowPaise), [months]);
  const annualCumulativeSeries = useMemo(
    () => months.map((m) => m.cumulativeSavingsPaise),
    [months]
  );

  const annualBounds = useMemo(() => {
    const all = [...annualInflowSeries, ...annualOutflowSeries, ...annualCumulativeSeries];
    if (all.length === 0) return { min: 0, max: 100000 };
    const minVal = Math.min(...all, 0);
    const maxVal = Math.max(...all, 100000);
    const range = maxVal - minVal || 1;
    return { min: minVal, max: maxVal + range * 0.14 };
  }, [annualInflowSeries, annualOutflowSeries, annualCumulativeSeries]);

  const annualInflowPoints = useMemo(
    () => computeTrajectoryPoints(annualInflowSeries, chartWidth, CHART_HEIGHT, annualBounds, PADDING),
    [annualInflowSeries, chartWidth, annualBounds]
  );
  const annualOutflowPoints = useMemo(
    () => computeTrajectoryPoints(annualOutflowSeries, chartWidth, CHART_HEIGHT, annualBounds, PADDING),
    [annualOutflowSeries, chartWidth, annualBounds]
  );
  const annualCumulativePoints = useMemo(
    () => computeTrajectoryPoints(annualCumulativeSeries, chartWidth, CHART_HEIGHT, annualBounds, PADDING),
    [annualCumulativeSeries, chartWidth, annualBounds]
  );

  // Daily 30-day series
  const days = useMemo(() => dailyData?.days ?? [], [dailyData?.days]);
  const dailyTotals = dailyData?.totals;

  const dailyInflowSeries = useMemo(() => days.map((d) => d.inflowPaise), [days]);
  const dailyOutflowSeries = useMemo(() => days.map((d) => d.outflowPaise), [days]);
  const dailyCumulativeSeries = useMemo(
    () => days.map((d) => d.cumulativeSavingsPaise),
    [days]
  );

  const dailyBounds = useMemo(() => {
    const all = [...dailyInflowSeries, ...dailyOutflowSeries, ...dailyCumulativeSeries];
    if (all.length === 0) return { min: 0, max: 50000 };
    const minVal = Math.min(...all, 0);
    const maxVal = Math.max(...all, 50000);
    const range = maxVal - minVal || 1;
    return { min: minVal, max: maxVal + range * 0.16 };
  }, [dailyInflowSeries, dailyOutflowSeries, dailyCumulativeSeries]);

  const dailyInflowPoints = useMemo(
    () => computeTrajectoryPoints(dailyInflowSeries, chartWidth, CHART_HEIGHT, dailyBounds, PADDING),
    [dailyInflowSeries, chartWidth, dailyBounds]
  );
  const dailyOutflowPoints = useMemo(
    () => computeTrajectoryPoints(dailyOutflowSeries, chartWidth, CHART_HEIGHT, dailyBounds, PADDING),
    [dailyOutflowSeries, chartWidth, dailyBounds]
  );
  const dailyCumulativePoints = useMemo(
    () => computeTrajectoryPoints(dailyCumulativeSeries, chartWidth, CHART_HEIGHT, dailyBounds, PADDING),
    [dailyCumulativeSeries, chartWidth, dailyBounds]
  );

  const currentInflowPoints = isAnnual ? annualInflowPoints : dailyInflowPoints;
  const currentOutflowPoints = isAnnual ? annualOutflowPoints : dailyOutflowPoints;
  const currentCumulativePoints = isAnnual ? annualCumulativePoints : dailyCumulativePoints;
  const activeBounds = isAnnual ? annualBounds : dailyBounds;

  const inflowPath = useMemo(() => pointsToCatmullRomSpline(currentInflowPoints), [currentInflowPoints]);
  const outflowPath = useMemo(() => pointsToCatmullRomSpline(currentOutflowPoints), [currentOutflowPoints]);
  const cumulativePath = useMemo(() => pointsToCatmullRomSpline(currentCumulativePoints), [currentCumulativePoints]);

  const baselineY = CHART_HEIGHT - PADDING.bottom;
  const inflowAreaPath = useMemo(
    () => pointsToAreaSplinePath(currentInflowPoints, baselineY),
    [currentInflowPoints, baselineY]
  );

  const handleTouchScrub = (evt: GestureResponderEvent) => {
    const itemsCount = isAnnual ? months.length : days.length;
    if (itemsCount === 0) return;

    const touchX = evt.nativeEvent.locationX;
    const drawableWidth = chartWidth - PADDING.horizontal * 2;
    const stepX = drawableWidth / Math.max(itemsCount - 1, 1);

    const rawIndex = (touchX - PADDING.horizontal) / stepX;
    const clampedIndex = Math.min(Math.max(0, Math.round(rawIndex)), itemsCount - 1);

    if (isAnnual) {
      if (clampedIndex !== activeMonthIndex) {
        if (Platform.OS !== 'web') Haptics.selectionAsync();
        setActiveMonthIndex(clampedIndex);
      }
    } else {
      if (clampedIndex !== activeDayIndex) {
        if (Platform.OS !== 'web') Haptics.selectionAsync();
        setActiveDayIndex(clampedIndex);
      }
    }
  };

  const activeMonth: AnnualTrajectoryMonth | undefined = months[activeMonthIndex];
  const activeDay: DailyTrajectoryPoint | undefined = days[activeDayIndex];

  const activeX = useMemo(() => {
    if (isAnnual) {
      return (
        annualInflowPoints[activeMonthIndex]?.x ??
        PADDING.horizontal +
          activeMonthIndex * ((chartWidth - PADDING.horizontal * 2) / Math.max(months.length - 1, 1))
      );
    }
    return (
      dailyInflowPoints[activeDayIndex]?.x ??
      PADDING.horizontal +
        activeDayIndex * ((chartWidth - PADDING.horizontal * 2) / Math.max(days.length - 1, 1))
    );
  }, [
    isAnnual,
    annualInflowPoints,
    activeMonthIndex,
    dailyInflowPoints,
    activeDayIndex,
    chartWidth,
    months.length,
    days.length,
  ]);

  // Clean 3-line grid (Top, Mid, Base) for airy reading
  const gridLevels = useMemo(() => {
    const range = activeBounds.max - activeBounds.min;
    const midY = PADDING.top + (CHART_HEIGHT - PADDING.top - PADDING.bottom) * 0.5;
    return [
      { val: activeBounds.max, y: PADDING.top },
      { val: activeBounds.min + range * 0.5, y: midY },
      { val: activeBounds.min, y: baselineY },
    ];
  }, [activeBounds, baselineY]);

  const showInflow = !isolatedLine || isolatedLine === 'inflow';
  const showOutflow = !isolatedLine || isolatedLine === 'outflow';
  const showCumulative = !isolatedLine || isolatedLine === 'cumulative';

  const summaryIncome = isAnnual
    ? annualTotals?.inflowPaise ?? 0
    : dailyTotals?.inflowPaise ?? 0;
  const summarySpent = isAnnual
    ? annualTotals?.outflowPaise ?? 0
    : dailyTotals?.outflowPaise ?? 0;
  const summaryNet = isAnnual
    ? annualTotals?.cumulativeSavingsPaise ?? 0
    : dailyTotals?.netSavingsPaise ?? 0;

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
      {/* 1. Clean Header + Year/Month Navigation */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {isAnnual ? 'Yearly cash flow' : dailyData?.monthLabel ?? 'Monthly trend'}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {isAnnual
              ? timeframe === 'CY'
                ? `January – December ${year}`
                : `Apr ${year} – Mar ${year + 1} (FY)`
              : `${dailyTotals?.activeDaysCount ?? 0} active spending days`}
          </Text>
        </View>

        <View style={styles.headerControls}>
          {isAnnual ? (
            <>
              <Pressable
                onPress={() => setTimeframe(timeframe === 'CY' ? 'FY' : 'CY')}
                style={[styles.fyChip, { backgroundColor: palette.bgSubtle }]}>
                <Text style={[styles.fyChipText, { color: palette.textSecondary }]}>
                  {timeframe}
                </Text>
              </Pressable>

              <View style={[styles.stepperWrap, { backgroundColor: palette.bgSubtle }]}>
                <Pressable
                  onPress={() => {
                    const idx = availableYears.indexOf(year);
                    if (idx < availableYears.length - 1) setYear(availableYears[idx + 1]);
                  }}
                  disabled={availableYears.indexOf(year) >= availableYears.length - 1}
                  hitSlop={8}
                  style={styles.arrowBtn}>
                  <ChevronLeft color={palette.textPrimary} size={15} strokeWidth={2} />
                </Pressable>
                <Text style={[styles.stepperText, { color: palette.textPrimary }]}>
                  {year}
                </Text>
                <Pressable
                  onPress={() => {
                    const idx = availableYears.indexOf(year);
                    if (idx > 0) setYear(availableYears[idx - 1]);
                  }}
                  disabled={availableYears.indexOf(year) <= 0}
                  hitSlop={8}
                  style={styles.arrowBtn}>
                  <ChevronRight color={palette.textPrimary} size={15} strokeWidth={2} />
                </Pressable>
              </View>
            </>
          ) : (
            <View style={[styles.stepperWrap, { backgroundColor: palette.bgSubtle }]}>
              <Pressable onPress={goToPrevMonth} hitSlop={8} style={styles.arrowBtn}>
                <ChevronLeft color={palette.textPrimary} size={15} strokeWidth={2} />
              </Pressable>
              <Text style={[styles.stepperText, { color: palette.textPrimary }]}>
                {dailyData ? dailyData.monthLabel.split(' ')[0].slice(0, 3) : 'Month'}
              </Text>
              <Pressable onPress={goToNextMonth} hitSlop={8} style={styles.arrowBtn}>
                <ChevronRight color={palette.textPrimary} size={15} strokeWidth={2} />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* 2. Simple Segmented View Toggle (Yearly vs 30-Day) */}
      <View style={[styles.segmentedBar, { backgroundColor: palette.bgSubtle }]}>
        <Pressable
          onPress={backToAnnual}
          style={[
            styles.segmentBtn,
            isAnnual && {
              backgroundColor: palette.bgSurface,
              shadowColor: palette.shadowColor,
            },
            isAnnual && styles.segmentBtnActiveShadow,
          ]}>
          <Text
            style={[
              styles.segmentText,
              { color: isAnnual ? palette.textPrimary : palette.textSecondary },
              isAnnual && styles.segmentTextActive,
            ]}>
            Yearly (12M)
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            const targetMonth = activeMonth ? activeMonth.monthNumber : selectedMonthNumber;
            drillDownToMonth(targetMonth);
          }}
          style={[
            styles.segmentBtn,
            !isAnnual && {
              backgroundColor: palette.bgSurface,
              shadowColor: palette.shadowColor,
            },
            !isAnnual && styles.segmentBtnActiveShadow,
          ]}>
          <Text
            style={[
              styles.segmentText,
              { color: !isAnnual ? palette.textPrimary : palette.textSecondary },
              !isAnnual && styles.segmentTextActive,
            ]}>
            30-Day Daily
          </Text>
        </Pressable>
      </View>

      {/* 3. Open Airy Headline Figures (No Box Overload) */}
      <View style={styles.summaryStrip}>
        <View style={styles.summaryCol}>
          <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
            Income
          </Text>
          <Text style={[styles.summaryValue, { color: palette.incomePositive }]}>
            {formatCompactPaise(summaryIncome)}
          </Text>
        </View>

        <View style={styles.summaryCol}>
          <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
            Spent
          </Text>
          <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
            {formatCompactPaise(summarySpent)}
          </Text>
        </View>

        <View style={styles.summaryCol}>
          <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
            Net saved
          </Text>
          <Text
            style={[
              styles.summaryValue,
              {
                color:
                  summaryNet >= 0 ? palette.brandPrimary : palette.alertCrimson,
              },
            ]}>
            {summaryNet >= 0 ? '+' : ''}
            {formatCompactPaise(summaryNet)}
          </Text>
        </View>
      </View>

      {/* 4. Airy Interactive Spline Canvas */}
      <View
        onLayout={onLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouchScrub}
        onResponderMove={handleTouchScrub}
        style={styles.chartArea}>
        {loading ? (
          <View style={styles.chartLoader}>
            <ActivityIndicator size="small" color={palette.brandPrimary} />
          </View>
        ) : (
          <Svg width={chartWidth} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="cleanIncomeWash" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={palette.chartIncome} stopOpacity="0.14" />
                <Stop offset="100%" stopColor={palette.chartIncome} stopOpacity="0.0" />
              </LinearGradient>
            </Defs>

            {/* Minimal 3-line Horizontal Guides */}
            {gridLevels.map((lvl, idx) => (
              <G key={`grid_${idx}`}>
                <Line
                  x1={PADDING.horizontal}
                  y1={lvl.y}
                  x2={chartWidth - PADDING.horizontal}
                  y2={lvl.y}
                  stroke={palette.chartGrid}
                  strokeWidth={1}
                  strokeDasharray={idx === 2 ? undefined : '4,4'}
                />
                <SvgText
                  x={PADDING.horizontal}
                  y={lvl.y - 5}
                  fill={palette.chartAxis}
                  fontSize="10"
                  fontWeight="500">
                  {formatCompactPaise(lvl.val)}
                </SvgText>
              </G>
            ))}

            {/* Subtle Soft Gradient Wash Under Income */}
            {showInflow && inflowAreaPath ? (
              <Path d={inflowAreaPath} fill="url(#cleanIncomeWash)" />
            ) : null}

            {/* Clean Curves */}
            {showCumulative && cumulativePath ? (
              <Path
                d={cumulativePath}
                stroke={palette.chartCumulative}
                strokeWidth={1.8}
                strokeDasharray="4,3"
                fill="none"
                strokeLinecap="round"
              />
            ) : null}

            {showOutflow && outflowPath ? (
              <Path
                d={outflowPath}
                stroke={palette.chartExpense}
                strokeWidth={2.2}
                fill="none"
                strokeLinecap="round"
              />
            ) : null}

            {showInflow && inflowPath ? (
              <Path
                d={inflowPath}
                stroke={palette.chartIncome}
                strokeWidth={2.4}
                fill="none"
                strokeLinecap="round"
              />
            ) : null}

            {/* Clean Vertical Crosshair Line */}
            <Line
              x1={activeX}
              y1={PADDING.top - 4}
              x2={activeX}
              y2={baselineY}
              stroke={palette.borderStrong}
              strokeWidth={1}
              strokeDasharray="3,3"
            />

            {/* Small, Crisp Data Dots (Zero Neon Halos) */}
            {showOutflow &&
              currentOutflowPoints.map((pt, idx) => {
                const isSelected = isAnnual ? idx === activeMonthIndex : idx === activeDayIndex;
                const hasVal = isAnnual
                  ? (months[idx]?.outflowPaise ?? 0) > 0
                  : (days[idx]?.outflowPaise ?? 0) > 0;
                if (!hasVal && !isSelected) return null;
                return (
                  <Circle
                    key={`out_${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4.2 : 2.5}
                    fill={palette.chartExpense}
                    stroke={palette.bgSurface}
                    strokeWidth={1.2}
                  />
                );
              })}

            {showInflow &&
              currentInflowPoints.map((pt, idx) => {
                const isSelected = isAnnual ? idx === activeMonthIndex : idx === activeDayIndex;
                const hasVal = isAnnual
                  ? (months[idx]?.inflowPaise ?? 0) > 0
                  : (days[idx]?.inflowPaise ?? 0) > 0;
                if (!hasVal && !isSelected) return null;
                return (
                  <Circle
                    key={`in_${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4.4 : 2.6}
                    fill={palette.chartIncome}
                    stroke={palette.bgSurface}
                    strokeWidth={1.2}
                  />
                );
              })}

            {showCumulative &&
              currentCumulativePoints.map((pt, idx) => {
                const isSelected = isAnnual ? idx === activeMonthIndex : idx === activeDayIndex;
                if (!isSelected) return null;
                return (
                  <Circle
                    key={`cum_${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.8}
                    fill={palette.chartCumulative}
                    stroke={palette.bgSurface}
                    strokeWidth={1.2}
                  />
                );
              })}
          </Svg>
        )}

        {/* Clean X-Axis Labels */}
        {isAnnual ? (
          <View style={styles.xAxisRow}>
            {months.map((m, idx) => {
              const isSelected = idx === activeMonthIndex;
              return (
                <Pressable
                  key={m.monthName}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync();
                    setActiveMonthIndex(idx);
                  }}
                  hitSlop={4}
                  style={styles.xTouch}>
                  <Text
                    style={[
                      styles.xText,
                      {
                        color: isSelected ? palette.brandPrimary : palette.chartAxis,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}>
                    {m.monthName.slice(0, 1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.xAxisRow}>
            {days
              .filter(
                (d) => d.dayNumber === 1 || d.dayNumber % 5 === 0 || d.dayNumber === days.length
              )
              .map((d) => {
                const isSelected = d.dayNumber - 1 === activeDayIndex;
                return (
                  <Pressable
                    key={`day_lbl_${d.dayNumber}`}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.selectionAsync();
                      setActiveDayIndex(d.dayNumber - 1);
                    }}
                    hitSlop={4}
                    style={styles.xTouch}>
                    <Text
                      style={[
                        styles.xText,
                        {
                          color: isSelected ? palette.brandPrimary : palette.chartAxis,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}>
                      {d.dayNumber}
                    </Text>
                  </Pressable>
                );
              })}
          </View>
        )}
      </View>

      {/* 5. Minimalist Tap-to-Isolate Legend */}
      <View style={styles.legendRow}>
        <Pressable
          onPress={() => toggleLineIsolation('inflow')}
          style={[
            styles.legendItem,
            isolatedLine === 'inflow' && { backgroundColor: palette.bgSubtle },
          ]}>
          <View style={[styles.legendDot, { backgroundColor: palette.chartIncome }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Income</Text>
        </Pressable>

        <Pressable
          onPress={() => toggleLineIsolation('outflow')}
          style={[
            styles.legendItem,
            isolatedLine === 'outflow' && { backgroundColor: palette.bgSubtle },
          ]}>
          <View style={[styles.legendDot, { backgroundColor: palette.chartExpense }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Spent</Text>
        </Pressable>

        <Pressable
          onPress={() => toggleLineIsolation('cumulative')}
          style={[
            styles.legendItem,
            isolatedLine === 'cumulative' && { backgroundColor: palette.bgSubtle },
          ]}>
          <View style={[styles.legendDot, { backgroundColor: palette.chartCumulative }]} />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>
            Cumulative
          </Text>
        </Pressable>
      </View>

      {/* 6. Clean Divider + Selected Period Readout */}
      {isAnnual && activeMonth ? (
        <View style={[styles.inspectorFooter, { borderTopColor: palette.borderHairline }]}>
          <View style={styles.inspectorTop}>
            <Text style={[styles.inspectorTitle, { color: palette.textPrimary }]}>
              {activeMonth.fullLabel}
            </Text>
            <Text style={[styles.inspectorCount, { color: palette.textSecondary }]}>
              {activeMonth.transactionCount}{' '}
              {activeMonth.transactionCount === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          <View style={styles.inspectorStatsRow}>
            <Text style={[styles.inspectorStat, { color: palette.incomePositive }]}>
              In +{formatPaise(activeMonth.inflowPaise)}
            </Text>
            <Text style={[styles.inspectorDot, { color: palette.textMuted }]}>•</Text>
            <Text style={[styles.inspectorStat, { color: palette.textPrimary }]}>
              Out -{formatPaise(activeMonth.outflowPaise)}
            </Text>
            <Text style={[styles.inspectorDot, { color: palette.textMuted }]}>•</Text>
            <Text
              style={[
                styles.inspectorStat,
                {
                  color:
                    activeMonth.netSavingsPaise >= 0
                      ? palette.brandPrimary
                      : palette.alertCrimson,
                },
              ]}>
              Net {activeMonth.netSavingsPaise >= 0 ? '+' : ''}
              {formatPaise(activeMonth.netSavingsPaise)}
            </Text>
          </View>

          <Pressable
            onPress={() => drillDownToMonth(activeMonth.monthNumber)}
            style={({ pressed }) => [
              styles.drillBtn,
              { backgroundColor: palette.brandSoft },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.drillBtnText, { color: palette.brandPrimary }]}>
              View 30-day daily chart for {activeMonth.monthName}
            </Text>
            <ChevronRight color={palette.brandPrimary} size={15} strokeWidth={2.2} />
          </Pressable>
        </View>
      ) : null}

      {!isAnnual && activeDay ? (
        <View style={[styles.inspectorFooter, { borderTopColor: palette.borderHairline }]}>
          <View style={styles.inspectorTop}>
            <Text style={[styles.inspectorTitle, { color: palette.textPrimary }]}>
              {activeDay.fullLabel} ({activeDay.dayOfWeek})
            </Text>
            <Text style={[styles.inspectorCount, { color: palette.textSecondary }]}>
              {activeDay.transactionCount}{' '}
              {activeDay.transactionCount === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          <View style={styles.inspectorStatsRow}>
            <Text style={[styles.inspectorStat, { color: palette.textPrimary }]}>
              Spent {activeDay.outflowPaise > 0 ? formatPaise(activeDay.outflowPaise) : '₹0'}
            </Text>
            <Text style={[styles.inspectorDot, { color: palette.textMuted }]}>•</Text>
            <Text style={[styles.inspectorStat, { color: palette.incomePositive }]}>
              Received {activeDay.inflowPaise > 0 ? formatPaise(activeDay.inflowPaise) : '₹0'}
            </Text>
            {activeDay.topMerchant ? (
              <>
                <Text style={[styles.inspectorDot, { color: palette.textMuted }]}>•</Text>
                <Text
                  style={[styles.inspectorStat, { color: palette.textSecondary }]}
                  numberOfLines={1}>
                  {activeDay.topMerchant}
                </Text>
              </>
            ) : null}
          </View>

          <Pressable
            onPress={backToAnnual}
            style={({ pressed }) => [
              styles.drillBtn,
              { backgroundColor: palette.bgSubtle },
              pressed && styles.pressed,
            ]}>
            <ChevronLeft color={palette.textPrimary} size={15} strokeWidth={2.2} />
            <Text style={[styles.drillBtnText, { color: palette.textPrimary }]}>
              Back to yearly overview
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 16,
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
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fyChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
  },
  fyChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 4,
  },
  arrowBtn: {
    padding: 2,
  },
  stepperText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    minWidth: 34,
    textAlign: 'center',
  },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  segmentBtnActiveShadow: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
  },
  segmentTextActive: {
    fontWeight: '600',
  },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  summaryCol: {
    gap: 2,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chartArea: {
    position: 'relative',
  },
  chartLoader: {
    height: CHART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: PADDING.horizontal - 4,
    paddingTop: 2,
  },
  xTouch: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    alignItems: 'center',
  },
  xText: {
    fontSize: 11,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
  },
  inspectorFooter: {
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  inspectorTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inspectorTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  inspectorCount: {
    fontSize: 12.5,
  },
  inspectorStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  inspectorStat: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  inspectorDot: {
    fontSize: 12,
  },
  drillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 2,
  },
  drillBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
