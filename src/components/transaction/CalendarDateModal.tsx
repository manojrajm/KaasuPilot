import { useSheetDrag } from '@/components/ui/Motion';
import Animated from 'react-native-reanimated';
import { themedStyles } from '@/hooks/useAppTheme';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface CalendarDateModalProps {
  visible: boolean;
  initialDate?: Date;
  onClose: () => void;
  onSelectDate: (date: Date) => void;
  onSelectFullMonth: (year: number, monthIndex: number) => void;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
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

export function CalendarDateModal({
  visible,
  initialDate,
  onClose,
  onSelectDate,
  onSelectFullMonth,
}: CalendarDateModalProps) {
  const styles = useStyles();
  const drag = useSheetDrag(onClose);
  const insets = useSafeAreaInsets();
  const today = new Date();

  // Selected viewing year and month
  const [viewYear, setViewYear] = useState<number>(() =>
    initialDate ? initialDate.getFullYear() : today.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    initialDate ? initialDate.getMonth() : today.getMonth()
  );

  // Month grid calculations
  const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayPress = (dayNum: number) => {
    const selected = new Date(viewYear, viewMonth, dayNum, 12, 0, 0);
    onSelectDate(selected);
    onClose();
  };

  const handleSelectToday = () => {
    onSelectDate(today);
    onClose();
  };

  const handleSelectMonth = () => {
    onSelectFullMonth(viewYear, viewMonth);
    onClose();
  };

  // Check if a day is today
  const isDayToday = (dayNum: number) => {
    return (
      today.getFullYear() === viewYear &&
      today.getMonth() === viewMonth &&
      today.getDate() === dayNum
    );
  };

  // Check if a day is currently selected
  const isDaySelected = (dayNum: number) => {
    if (!initialDate) return false;
    return (
      initialDate.getFullYear() === viewYear &&
      initialDate.getMonth() === viewMonth &&
      initialDate.getDate() === dayNum
    );
  };

  return (
    <Modal visible={visible} animationType="none" transparent onShow={drag.prepare} onRequestClose={drag.dismiss}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={drag.dismiss} />

        <Animated.View style={[styles.sheet, drag.dragStyle, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
          {/* Top Drag Handle */}
          <View {...drag.panHandlers} style={styles.dragHandleContainer}>
            <View style={styles.dragHandleBar} />
          </View>

          {/* Header */}
          <View {...drag.panHandlers} style={styles.header}>
            <View>
              <View style={styles.badgeRow}>
                <Text style={styles.badgeIcon}>📅</Text>
                <Text style={styles.badgeText}>Choose dates</Text>
              </View>
              <Text style={styles.title}>Select Specific Date</Text>
            </View>

            <Pressable onPress={drag.dismiss} style={styles.closeBtn} hitSlop={10}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          {/* Month & Year Stepper */}
          <View style={styles.navBar}>
            <Pressable onPress={handlePrevMonth} style={styles.arrowBtn} hitSlop={8}>
              <Text style={styles.arrowText}>◀</Text>
            </Pressable>

            <View style={styles.monthHeader}>
              <Text style={styles.monthTitle}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <Text style={styles.monthSub}>Tap any day to inspect ledger</Text>
            </View>

            <Pressable onPress={handleNextMonth} style={styles.arrowBtn} hitSlop={8}>
              <Text style={styles.arrowText}>▶</Text>
            </Pressable>
          </View>

          {/* Weekday Row */}
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((wd) => (
              <Text key={wd} style={styles.weekdayText}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Days Matrix */}
          <View style={styles.daysGrid}>
            {/* Blank leading slots */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <View key={`empty-${idx}`} style={styles.daySlotEmpty} />
            ))}

            {/* Days of month */}
            {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const isToday = isDayToday(dayNum);
              const isSelected = isDaySelected(dayNum);

              return (
                <Pressable
                  key={`day-${dayNum}`}
                  onPress={() => handleDayPress(dayNum)}
                  style={({ pressed }) => [
                    styles.daySlot,
                    isToday && styles.daySlotToday,
                    isSelected && styles.daySlotSelected,
                    pressed && styles.daySlotPressed,
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      isToday && styles.dayTextToday,
                      isSelected && styles.dayTextSelected,
                    ]}>
                    {dayNum}
                  </Text>
                  {isToday && !isSelected ? <View style={styles.todayDot} /> : null}
                </Pressable>
              );
            })}
          </View>

          {/* Quick Action Shortcuts Footer */}
          <View style={styles.shortcutsRow}>
            <Pressable onPress={handleSelectToday} style={styles.shortcutBtn}>
              <Text style={styles.shortcutBtnText}>⚡ Jump to Today</Text>
            </Pressable>

            <Pressable onPress={handleSelectMonth} style={[styles.shortcutBtn, styles.shortcutBtnSecondary]}>
              <Text style={[styles.shortcutBtnText, styles.shortcutBtnTextSecondary]}>
                🗓️ Full Month ({MONTH_NAMES[viewMonth].slice(0, 3)})
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 560,
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: palette.brandBorder,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 14,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  dragHandleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.bgSubtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeIcon: {
    fontSize: 10,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: palette.brandPrimary,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: palette.textPrimary,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: palette.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.bgSubtle,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    color: palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  monthHeader: {
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: palette.textPrimary,
    letterSpacing: 0.5,
  },
  monthSub: {
    fontSize: 9.5,
    color: palette.textMuted,
    marginTop: 1,
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 2,
  },
  weekdayText: {
    width: 40,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '800',
    color: palette.textMuted,
    letterSpacing: 0.8,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  daySlotEmpty: {
    width: '14.28%',
    height: 42,
  },
  daySlot: {
    width: '14.28%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  daySlotToday: {
    borderWidth: 1,
    borderColor: palette.brandPrimary,
    backgroundColor: palette.brandSoft,
  },
  daySlotSelected: {
    backgroundColor: palette.brandPrimary,
  },
  daySlotPressed: {
    opacity: 0.6,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  dayTextToday: {
    color: palette.brandPrimary,
    fontWeight: '900',
  },
  dayTextSelected: {
    color: palette.textInverse,
    fontWeight: '900',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.brandPrimary,
    position: 'absolute',
    bottom: 4,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 6,
  },
  shortcutBtn: {
    flex: 1,
    backgroundColor: palette.brandSoft,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  shortcutBtnSecondary: {
    backgroundColor: palette.bgSubtle,
    borderColor: palette.borderHairline,
  },
  shortcutBtnText: {
    color: palette.brandPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  shortcutBtnTextSecondary: {
    color: palette.textPrimary,
  },
}));
