import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useDashboardFill, useStatementBalance, useStatementEntrance } from '@/components/home/StatementGate';
import { MotionButton } from '@/components/ui/Motion';
import { Text } from '@/components/ui/Typography';
import type { SpendingVelocityTelemetry } from '@/domain/budget/spendingVelocity';
import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SpendingVelocityGaugeProps {
  telemetry: SpendingVelocityTelemetry | null;
  hasSalary: boolean;
  onPressDetails: () => void;
}

const money = (paise: number) => formatPaise(paise, { prefix: '₹', showPaise: true });

export function SpendingVelocityGauge({ telemetry, hasSalary, onPressDetails }: SpendingVelocityGaugeProps) {
  const { palette: p } = useAppTheme();
  const average = telemetry?.dailyBurnRatePaise ?? 0;
  const target = telemetry?.dailySafeTargetPaise ?? 0;
  const configured = !!telemetry && hasSalary;
  const difference = target - average;
  const over = difference < 0;
  const near = target > 0 && average >= target * 0.9;
  const status = over ? 'Over target' : !target ? 'No budget' : !difference ? 'At target' : near ? 'Near target' : 'On track';
  const warn = near || !target;
  const color = over ? p.alertCrimson : warn ? p.cautionAmber : p.incomePositive;
  const soft = over ? p.alertSoft : warn ? p.cautionSoft : p.incomeSoft;
  const scale = Math.max(average, target, 1);
  const entrance = useStatementEntrance(0.26);
  const fill = useDashboardFill(100 * average / scale, 0.26);
  const avgDisplay = useStatementBalance(average, 0.26);
  const targetDisplay = useStatementBalance(target, 0.26);
  const detail = !hasSalary ? 'Set up salary in Profile' : !telemetry ? 'Waiting for cycle data' :
    !target && !average ? 'No available balance for this cycle' :
    !difference ? 'Average matches your daily target' :
    money(Math.abs(difference)) + (over ? ' above' : ' below') + ' daily target';

  return (
    <Animated.View style={entrance}>
      <MotionButton onPress={onPressDetails} accessibilityHint={hasSalary ? 'View insights' : 'Open profile'}
        style={[s.card, { backgroundColor: p.bgSurface, borderColor: p.borderHairline }]}>
        <View style={s.header}>
          <Text style={[s.title, { color: p.textPrimary }]}>Daily spending</Text>
          {configured && <Text style={[s.badge, { backgroundColor: soft, color }]}>{status}</Text>}
        </View>
        <View style={s.row}>
          <View style={s.metric}>
            <Text style={[s.label, { color: p.textSecondary }]}>Avg / day</Text>
            <Text style={[s.value, { color: p.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
              {telemetry ? money(avgDisplay) : '—'}
            </Text>
          </View>
          <View style={[s.rule, { backgroundColor: p.borderHairline }]} />
          <View style={s.metric}>
            <Text style={[s.label, { color: p.textSecondary }]}>Target / day</Text>
            <Text style={[s.value, { color: configured ? p.incomePositive : p.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit>
              {configured ? money(targetDisplay) : '—'}
            </Text>
          </View>
        </View>
        {configured && (
          <View style={[s.track, { backgroundColor: p.bgSubtle }]}>
            <Animated.View style={[s.fill, { backgroundColor: color }, fill]} />
            {over && target > 0 && (
              <View style={[s.mark, { left: `${100 * target / scale}%`, backgroundColor: p.textPrimary }]} />
            )}
          </View>
        )}
        <View style={s.row}>
          <Text style={[s.caption, { color: hasSalary ? p.textSecondary : p.brandPrimary }]}>{detail}</Text>
          <ChevronRight color={p.textSecondary} size={16} />
        </View>
      </MotionButton>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingVertical: 14, borderRadius: 22, borderWidth: 1, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  title: { fontSize: 15, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center' },
  metric: { flex: 1, minWidth: 0, gap: 3 },
  rule: { width: 1, height: 36, marginHorizontal: 14 },
  label: { fontSize: 12, fontWeight: '500' },
  value: { fontSize: 23, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 5 },
  fill: { height: 5, borderRadius: 5 },
  mark: { position: 'absolute', width: 2, top: -3, bottom: -3, borderRadius: 2 },
  caption: { flex: 1, fontSize: 12, fontWeight: '500' },
});
