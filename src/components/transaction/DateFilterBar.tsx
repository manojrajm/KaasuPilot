import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';
import { CalendarDateModal } from './CalendarDateModal';

export type DateFilterPreset =
  | 'today'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'all_time'
  | 'custom';

export interface DateFilterRange {
  startDate?: string;
  endDate?: string;
  scopeLabel: string;
  preset: DateFilterPreset;
}

interface DateFilterBarProps {
  currentFilter: DateFilterRange;
  onFilterChange: (filter: DateFilterRange) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function computeFilterRange(preset: DateFilterPreset, offsetMonth = 0): DateFilterRange {
  const now = new Date();

  if (preset === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return {
      preset: 'today',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      scopeLabel: `Today (${now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`,
    };
  }

  if (preset === 'this_week') {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), diff + 6, 23, 59, 59, 999);
    return {
      preset: 'this_week',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      scopeLabel: `This week (${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} - ${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`,
    };
  }

  if (preset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return {
      preset: 'last_month',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      scopeLabel: `${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`,
    };
  }

  if (preset === 'all_time') {
    return {
      preset: 'all_time',
      startDate: undefined,
      endDate: undefined,
      scopeLabel: 'All time',
    };
  }

  const targetYear = now.getFullYear();
  const targetMonth = now.getMonth() + offsetMonth;
  const start = new Date(targetYear, targetMonth, 1, 0, 0, 0);
  const end = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);
  return {
    preset: 'this_month',
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    scopeLabel: `${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`,
  };
}

export function DateFilterBar({ currentFilter, onFilterChange }: DateFilterBarProps) {
  const { palette } = useAppTheme();
  const [activeMonthOffset, setActiveMonthOffset] = useState<number>(0);
  const [showCalendarModal, setShowCalendarModal] = useState<boolean>(false);

  const presets: { id: DateFilterPreset; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'this_week', label: 'This week' },
    { id: 'this_month', label: 'This month' },
    { id: 'custom', label: 'Pick date' },
    { id: 'last_month', label: 'Last month' },
    { id: 'all_time', label: 'All time' },
  ];

  const handleSelectPreset = (preset: DateFilterPreset) => {
    if (preset === 'custom') {
      setShowCalendarModal(true);
      return;
    }
    setActiveMonthOffset(0);
    onFilterChange(computeFilterRange(preset, 0));
  };

  const handlePrevMonth = () => {
    const nextOffset = activeMonthOffset - 1;
    setActiveMonthOffset(nextOffset);
    onFilterChange(computeFilterRange('this_month', nextOffset));
  };

  const handleNextMonth = () => {
    const nextOffset = activeMonthOffset + 1;
    setActiveMonthOffset(nextOffset);
    onFilterChange(computeFilterRange('this_month', nextOffset));
  };

  const handleSelectParticularDate = (date: Date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
    onFilterChange({
      preset: 'custom',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      scopeLabel: date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    });
  };

  const handleSelectFullMonthFromModal = (year: number, monthIndex: number) => {
    const start = new Date(year, monthIndex, 1, 0, 0, 0);
    const end = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
    onFilterChange({
      preset: 'this_month',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      scopeLabel: `${MONTH_NAMES[monthIndex]} ${year}`,
    });
  };

  const initialCalendarDate = currentFilter.startDate
    ? new Date(currentFilter.startDate)
    : new Date();

  const isNextDisabled = activeMonthOffset >= 0 && currentFilter.preset === 'this_month';

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetsScroll}>
        {presets.map((p) => {
          const isSelected =
            currentFilter.preset === p.id &&
            (p.id !== 'this_month' || activeMonthOffset === 0);

          return (
            <Pressable
              key={p.id}
              onPress={() => handleSelectPreset(p.id)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isSelected ? palette.brandSoft : palette.bgSurface,
                  borderColor: isSelected ? palette.brandPrimary : palette.borderHairline,
                },
              ]}>
              <Text
                style={[
                  styles.presetChipText,
                  { color: isSelected ? palette.brandPrimary : palette.textSecondary },
                  isSelected && styles.presetChipTextActive,
                ]}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.stepperRow,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
          },
        ]}>
        <Pressable
          onPress={handlePrevMonth}
          style={[styles.stepBtn, { backgroundColor: palette.bgSubtle }]}
          hitSlop={8}>
          <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
        </Pressable>

        <Pressable
          onPress={() => setShowCalendarModal(true)}
          style={({ pressed }) => [styles.centerScope, pressed && styles.pressed]}>
          <Calendar color={palette.brandPrimary} size={15} strokeWidth={2} />
          <Text style={[styles.scopeTitle, { color: palette.textPrimary }]} numberOfLines={1}>
            {currentFilter.scopeLabel}
          </Text>
          <ChevronDown color={palette.textSecondary} size={14} strokeWidth={2} />
        </Pressable>

        <Pressable
          onPress={handleNextMonth}
          disabled={isNextDisabled}
          style={[
            styles.stepBtn,
            { backgroundColor: palette.bgSubtle },
            isNextDisabled && styles.disabledBtn,
          ]}
          hitSlop={8}>
          <ChevronRight color={palette.textPrimary} size={16} strokeWidth={2} />
        </Pressable>
      </View>

      <CalendarDateModal
        visible={showCalendarModal}
        initialDate={initialCalendarDate}
        onClose={() => setShowCalendarModal(false)}
        onSelectDate={handleSelectParticularDate}
        onSelectFullMonth={handleSelectFullMonthFromModal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  presetsScroll: {
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  presetChipTextActive: {
    fontWeight: '600',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.35,
  },
  centerScope: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
  },
  scopeTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
