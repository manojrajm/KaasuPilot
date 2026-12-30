import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { ChevronLeft, ChevronRight, ChartNoAxesCombined } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Typography';
import { formatCompactPaise, formatPaise } from '@/domain/money/format';
import { cashFlowScale } from '@/domain/budget/cashFlowScale';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAnnualTrajectory } from '@/hooks/useAnnualTrajectory';

const height = 164;
const money = (n: number) => formatPaise(n, { showPaise: true });
const axisLabel = (n: number) => Math.abs(n) < 100000
  ? money(n) : formatCompactPaise(n, '₹').replace('.0', '');

export function AnnualTrajectoryMatrix() {
  const { palette: p, experience } = useAppTheme();
  const {
    granularity, year, setYear, selectedMonthNumber, dailyYear,
    goToPrevMonth, goToNextMonth, drillDownToMonth, backToAnnual,
    timeframe, setTimeframe, availableYears, isolatedLine, toggleLineIsolation,
    annualData, dailyData, loading, refresh,
  } = useAnnualTrajectory();
  const [selection, setSelection] = useState<{ period: string; index: number }>();
  const [width, setWidth] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const annual = granularity === 'annual';
  const fiscal = timeframe === 'FY';
  const period = annual ? timeframe + year : dailyYear + '-' + selectedMonthNumber;
  const data = annual ? annualData : dailyData;
  const points = annual ? annualData?.months ?? [] : dailyData?.days ?? [];
  const lastActive = points.reduce((last, point, i) => point.transactionCount ? i : last, -1);
  const monthIndex = annualData?.months.findIndex(m => m.monthNumber === selectedMonthNumber) ?? 0;
  const fallback = annual && points[monthIndex]?.transactionCount ? monthIndex : Math.max(0, lastActive);
  const index = selection?.period === period ? selection.index : fallback;
  const selected = points[index];
  const trend = isolatedLine === 'cumulative';
  const income = !isolatedLine || isolatedLine === 'inflow';
  const spent = !isolatedLine || isolatedLine === 'outflow';
  const values = points.flatMap(item => trend ? [item.cumulativeSavingsPaise] :
    [income ? item.inflowPaise : 0, spent ? item.outflowPaise : 0]);
  const { ticks, y } = cashFlowScale(values, height);
  const slot = Math.max(44, width / Math.max(1, points.length));
  const plotWidth = slot * points.length;
  const x = (i: number) => slot * (i + 0.5);
  const line = trend ? points.map((item, i) =>
    (i ? 'L' : 'M') + x(i) + ' ' + y(item.cumulativeSavingsPaise)).join(' ') : '';
  const offset = Math.max(0, Math.min(plotWidth - width, x(index) - width / 2));
  const startYear = Math.min(...availableYears, new Date().getFullYear()) - (fiscal ? 1 : 0);
  const endYear = Math.max(...availableYears, new Date().getFullYear());
  const title = annual ? (fiscal ? year + ' – ' + (year + 1) : String(year)) :
    new Date(dailyYear, selectedMonthNumber - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const ready = annual ? annualData?.year === year && annualData.timeframe === timeframe :
    dailyData?.year === dailyYear && dailyData.monthNumber === selectedMonthNumber;
  const feedback = () => {
    if (experience.hapticsEnabled && Platform.OS !== 'web') void Haptics.selectionAsync();
  };
  const openDays = () => {
    if (annual && lastActive < 0) {
      drillDownToMonth(selectedMonthNumber);
    } else if (annual && selected && 'monthNumber' in selected) {
      setSelection(undefined);
      drillDownToMonth(selected.monthNumber);
    }
  };

  return (
    <View style={[s.card, { backgroundColor: p.bgSurface, borderColor: p.borderHairline }]}>
      <View style={s.row}>
        <Text style={[s.heading, { color: p.textPrimary }]}>Cash flow</Text>
        <View style={[s.toggle, { backgroundColor: p.bgSubtle }]}>
          {['Year', 'Daily'].map((label, i) => {
            const active = annual === (i === 0);
            return (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: active }}
                onPress={() => {
                  if (active || !ready) return;
                  feedback();
                  if (annual) openDays();
                  else {
                    setSelection({ period: timeframe + year, index: monthIndex });
                    backToAnnual();
                  }
                }}
                style={[s.tab, active && { backgroundColor: p.brandPrimary }]}>
                <Text style={[s.small, { color: active ? p.textInverse : p.textSecondary }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={s.row}>
        <Pressable accessibilityLabel={annual ? 'Previous year' : 'Previous month'} accessibilityRole="button"
          disabled={annual && year <= startYear}
          onPress={annual ? () => setYear(year - 1) : goToPrevMonth} style={s.arrow}>
          <ChevronLeft size={19} color={annual && year <= startYear ? p.borderStrong : p.textPrimary} />
        </Pressable>
        <Pressable disabled={!annual || !ready} accessibilityRole={annual ? 'button' : 'text'}
          accessibilityHint={annual ? 'Switch between calendar and financial years' : undefined}
          onPress={() => {
            feedback();
            if (selectedMonthNumber <= 3) setYear(year + (fiscal ? 1 : -1));
            setTimeframe(fiscal ? 'CY' : 'FY');
          }} style={s.period}>
          <Text style={[s.bold, { color: p.textPrimary }]}>{title}</Text>
          {annual && <Text style={[s.small, { color: p.brandPrimary }]}>{fiscal ? 'Apr – Mar ⇄' : 'Jan – Dec ⇄'}</Text>}
        </Pressable>
        <Pressable accessibilityLabel={annual ? 'Next year' : 'Next month'} accessibilityRole="button"
          disabled={annual && year >= endYear}
          onPress={annual ? () => setYear(year + 1) : goToNextMonth} style={s.arrow}>
          <ChevronRight size={19} color={annual && year >= endYear ? p.borderStrong : p.textPrimary} />
        </Pressable>
      </View>

      {!ready || !data || !selected ? (
        <View style={[s.empty, { minHeight: 462 }]}>
          {loading ? <ActivityIndicator color={p.brandPrimary} /> :
            <Pressable onPress={refresh}><Text style={{ color: p.brandPrimary }}>Retry loading cash flow</Text></Pressable>}
        </View>
      ) : lastActive < 0 ? (
        <View style={s.empty}>
          <ChartNoAxesCombined size={32} color={p.chartAxis} />
          <Text style={{ color: p.textSecondary }}>No transactions for this period</Text>
        </View>
      ) : (
        <>
          <View style={s.row}>
            {([
              ['inflow', 'Income', p.chartIncome, data.totals.inflowPaise],
              ['outflow', 'Spent', p.chartExpense, data.totals.outflowPaise],
              ['cumulative', 'Savings', p.chartCumulative, data.totals.netSavingsPaise],
            ] as const).map(([key, label, color, amount]) => (
              <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: isolatedLine === key }}
                accessibilityLabel={label + ' ' + money(amount)}
                accessibilityHint={key === 'cumulative' ? 'Toggle running savings' : 'Toggle this series alone'}
                onPress={() => { feedback(); toggleLineIsolation(key); }}
                style={[s.metric, { borderColor: isolatedLine === key ? color : p.borderHairline,
                  backgroundColor: isolatedLine === key ? p.bgSubtle : p.bgSurface }]}>
                <Text style={[s.small, { color: p.textSecondary }]}>{label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={[s.bold, { color }]}>{axisLabel(amount)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[s.small, { color: p.textSecondary }]}>
            {trend ? 'Running savings' : isolatedLine ? 'Tap again to compare both' : 'Tap a total to focus'} · Swipe for dates
          </Text>
          <View style={s.chart}>
            <View style={{ width: 56 }}>
              {ticks.map(tick => (
                <Text key={tick} numberOfLines={1} adjustsFontSizeToFit
                  style={[s.tick, { top: y(tick) - 9, color: p.chartAxis }]}>{axisLabel(tick)}</Text>
              ))}
            </View>
            <View style={s.viewport} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
              {ticks.map(tick => <View key={tick} style={[s.grid, { top: y(tick), backgroundColor: p.chartGrid }]} />)}
              {!!width && <ScrollView key={period + '/' + width} horizontal ref={scroll}
                contentOffset={{ x: offset, y: 0 }}
                onContentSizeChange={() => scroll.current?.scrollTo({ x: offset, animated: false })}
                showsHorizontalScrollIndicator={false}>
                <View style={{ width: plotWidth, flexDirection: 'row', paddingTop: 8 }}>
                  <Animated.View layout={LinearTransition.duration(190)} pointerEvents="none"
                    style={[s.highlight, { left: index * slot + 2, width: slot - 4, backgroundColor: p.brandSoft }]} />
                  {trend && (
                    <Animated.View entering={FadeIn.duration(360)} pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <Svg width={plotWidth} height={height + 16} viewBox={'0 -8 ' + plotWidth + ' ' + (height + 16)}>
                        <Defs>
                          <LinearGradient id="savings" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={p.chartCumulative} stopOpacity={0.32} />
                            <Stop offset="1" stopColor={p.chartCumulative} stopOpacity={0.03} />
                          </LinearGradient>
                        </Defs>
                        <Path d={line + ' L' + x(points.length - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + ' Z'} fill="url(#savings)" />
                        <Path d={line} stroke={p.chartCumulative} strokeWidth={3} strokeLinejoin="round" fill="none" />
                        {points.map((item, i) => <Circle key={i} cx={x(i)} cy={y(item.cumulativeSavingsPaise)}
                          r={index === i ? 5 : 2.5} fill={p.bgSurface} stroke={p.chartCumulative} strokeWidth={2} />)}
                      </Svg>
                    </Animated.View>
                  )}
                  {points.map((item, i) => (
                    <Pressable key={item.fullLabel} style={{ width: slot, alignItems: 'center' }}
                      accessibilityRole="button" accessibilityState={{ selected: index === i }}
                      accessibilityLabel={item.fullLabel + ', income ' + money(item.inflowPaise) + ', spent ' + money(item.outflowPaise)}
                      onPress={() => { feedback(); setSelection({ period, index: i }); }}>
                      <View style={s.bars}>
                        {([income && item.inflowPaise, spent && item.outflowPaise] as const).map((value, j) =>
                          value === false ? null : (
                            <Animated.View key={String(isolatedLine) + j}
                              entering={ZoomIn.delay((i % 7) * 32).duration(310)}
                              style={{ width: isolatedLine ? 18 : 10, borderRadius: 5,
                                height: value ? Math.max(2, height - y(value)) : 1,
                                backgroundColor: !value ? p.chartGrid : j ? p.chartExpense : p.chartIncome }} />
                          ))}
                      </View>
                      <Text style={[s.date, { color: index === i ? p.brandPrimary : p.chartAxis }]}>
                        {'monthName' in item ? item.monthName : item.dayNumber}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>}
            </View>
          </View>
          <Animated.View key={selected.fullLabel + isolatedLine} entering={FadeInDown.duration(210)}
            style={[s.detail, { backgroundColor: p.bgSubtle }]}>
            <View style={s.row}>
              <Text style={[s.bold, { color: p.textPrimary }]}>{selected.fullLabel}</Text>
              {annual && <Pressable accessibilityRole="button" hitSlop={8} onPress={openDays}>
                <Text style={[s.small, { color: p.brandPrimary }]}>View days →</Text>
              </Pressable>}
            </View>
            <Text style={[s.small, { color: p.textSecondary }]}>
              {selected.transactionCount} {selected.transactionCount === 1 ? 'transaction' : 'transactions'}
              {'topMerchant' in selected && selected.topMerchant ? ' · ' + selected.topMerchant : ''}
            </Text>
            <View style={s.row}>
              <Text style={[s.value, { color: p.chartIncome }]}>+{money(selected.inflowPaise)}</Text>
              <Text style={[s.value, { color: p.chartExpense }]}>−{money(selected.outflowPaise)}</Text>
            </View>
            <View style={s.row}>
              <Text style={[s.small, { color: p.textSecondary }]}>{trend ? 'Running savings' : 'Net savings'}</Text>
              <Text style={[s.bold, { color: p.textPrimary }]}>{money(trend ? selected.cumulativeSavingsPaise : selected.netSavingsPaise)}</Text>
            </View>
          </Animated.View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' },
  heading: { fontWeight: '700', fontSize: 19 },
  toggle: { flexDirection: 'row', padding: 3, borderRadius: 14 },
  tab: { borderRadius: 11, paddingHorizontal: 13, minHeight: 36, justifyContent: 'center' },
  period: { alignItems: 'center', gap: 2 },
  arrow: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  small: { fontSize: 12, fontWeight: '500' },
  bold: { fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'] },
  metric: { flex: 1, alignItems: 'center', gap: 4, padding: 8, borderRadius: 14, borderWidth: 1 },
  chart: { flexDirection: 'row', paddingVertical: 4 },
  viewport: { flex: 1 },
  tick: { position: 'absolute', left: 0, right: 6, marginTop: 8, fontSize: 11, lineHeight: 18 },
  grid: { position: 'absolute', left: 0, right: 0, marginTop: 8, height: 1 },
  bars: { height, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  highlight: { position: 'absolute', top: 0, bottom: 0, borderRadius: 12, opacity: 0.65 },
  date: { fontSize: 12, fontWeight: '600', paddingVertical: 9 },
  detail: { borderRadius: 16, padding: 14, gap: 8 },
  value: { fontWeight: '600', fontSize: 14, fontVariant: ['tabular-nums'] },
  empty: { minHeight: 210, alignItems: 'center', justifyContent: 'center', gap: 10 },
});
