import React, { useEffect, useMemo, useState } from 'react';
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
import { Calendar, ChevronLeft, Landmark, List, Plus } from 'lucide-react-native';

import { useLoans } from '@/hooks/useLoans';
import { useAppTheme } from '@/hooks/useAppTheme';
import { LoanCard } from '@/components/loans/LoanCard';
import { DueDatesCalendar } from '@/components/loans/DueDatesCalendar';
import { LoanHealthScoreCard } from '@/components/loans/LoanHealthScoreCard';
import { PrepaymentSimulatorModal } from '@/components/loans/PrepaymentSimulatorModal';
import { AmortisationModal } from '@/components/loans/AmortisationModal';
import { TeslaHudModal } from '@/components/ui/TeslaHudModal';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { simulateDebtPayoff } from '@/domain/loans/debtPayoff';
import { instalmentFromEventId } from '@/domain/loans/dueEvents';
import { formatPaise } from '@/domain/money/format';
import { Loan, PrepaymentStrategy } from '@/domain/types';

export default function LoansScreen() {
  const router = useRouter();
  const safeAreaInsets = useSafeAreaInsets();
  const { palette } = useAppTheme();

  const {
    loans,
    healthBreakdown,
    calendarEvents,
    selectedYear,
    selectedMonthIndex,
    goToNextMonth,
    goToPrevMonth,
    markPaid,
    recordPrepayment,
  } = useLoans();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const [selectedLoanForPrepay, setSelectedLoanForPrepay] = useState<Loan | null>(null);
  const [selectedLoanForSchedule, setSelectedLoanForSchedule] = useState<Loan | null>(null);
  const [hudModal, setHudModal] = useState<{
    visible: boolean;
    title: string;
    subtitle?: string;
    icon?: string;
    badge?: string;
    accentColor?: string;
  }>({
    visible: false,
    title: '',
  });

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

  const activeLoans = loans.filter((l) => l.status === 'active' && l.balancePaise > 0);
  const totalDebtPaise = activeLoans.reduce((sum, l) => sum + l.balancePaise, 0);
  const totalMonthlyEmiPaise = activeLoans.reduce((sum, l) => sum + l.emiPaise, 0);

  const payoffComparison = useMemo(() => {
    return simulateDebtPayoff(loans, 1000000);
  }, [loans]);

  const topAvalancheEntry = payoffComparison.avalanche.monthlyOrder[0];
  const topAvalancheLoan = topAvalancheEntry
    ? loans.find((l) => l.id === topAvalancheEntry.loanId)
    : undefined;
  const topAvalancheDesc = topAvalancheLoan
    ? `Prioritizes ${(topAvalancheLoan.annualRateBps / 100).toFixed(1)}% ${topAvalancheLoan.name} first`
    : 'Focuses on the highest interest rate loan first';

  const handleMarkLoanPaid = async (loanId: string) => {
    const res = await markPaid(loanId);
    if (res.ok) {
      setHudModal({
        visible: true,
        title: 'EMI payment recorded',
        subtitle: `${formatPaise(res.amountPaise)} deducted and schedule updated.`,
        icon: '✓',
        badge: 'Payment saved',
        accentColor: palette.incomePositive,
      });
    } else {
      setHudModal({
        visible: true,
        title: 'Could not record payment',
        subtitle: res.reason,
        icon: '⚠️',
        badge: 'Action needed',
        accentColor: palette.alertCrimson,
      });
    }
  };

  const handleApplyPrepayment = async (
    loanId: string,
    lumpSumPaise: number,
    strategy: PrepaymentStrategy
  ) => {
    await recordPrepayment(loanId, lumpSumPaise, strategy);
    setHudModal({
      visible: true,
      title: 'Prepayment recorded',
      subtitle: `Applied ${formatPaise(lumpSumPaise)} extra payment and recalculated schedule.`,
      icon: '✓',
      badge: 'Schedule updated',
      accentColor: palette.brandPrimary,
    });
  };

  const handleCalendarMarkPaid = async (eventId: string, sourceId: string) => {
    const k = instalmentFromEventId(eventId);
    const loan = loans.find((l) => l.id === sourceId);
    if (!loan || k === null) return;

    if (k <= loan.monthsPaid) {
      setHudModal({
        visible: true,
        title: 'Already paid',
        subtitle: `Instalment #${k} has already been marked as paid.`,
        icon: '✓',
        badge: 'Completed',
        accentColor: palette.incomePositive,
      });
      return;
    }

    if (k > loan.monthsPaid + 1) {
      setHudModal({
        visible: true,
        title: 'Pay earlier EMI first',
        subtitle: `Please mark instalment #${loan.monthsPaid + 1} paid before #${k}.`,
        icon: '⚠️',
        badge: 'Order check',
        accentColor: palette.cautionAmber,
      });
      return;
    }

    const res = await markPaid(loan.id);
    if (res.ok) {
      setHudModal({
        visible: true,
        title: 'EMI payment recorded',
        subtitle: `Instalment #${k} (${formatPaise(res.amountPaise)}) marked paid.`,
        icon: '✓',
        badge: 'Saved',
        accentColor: palette.incomePositive,
      });
    } else {
      setHudModal({
        visible: true,
        title: 'Could not record payment',
        subtitle: res.reason,
        icon: '⚠️',
        badge: 'Error',
        accentColor: palette.alertCrimson,
      });
    }
  };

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
        nestedScrollEnabled={true}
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
                Loans & EMIs
              </Text>
              <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
                Schedules, prepayments, and due dates
              </Text>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/loan-form')}
                style={[styles.addBtn, { backgroundColor: palette.brandPrimary }]}
                hitSlop={8}>
                <Plus color="#FFFFFF" size={16} strokeWidth={2.4} />
                <Text style={styles.addBtnText}>Add</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/')}
                style={[
                  styles.homeBackBtn,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}
                hitSlop={8}>
                <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
              </Pressable>
            </View>
          </View>

          {/* 2. Segmented Switcher: Active Loans vs Calendar */}
          <View style={[styles.segmentedBar, { backgroundColor: palette.bgSubtle }]}>
            <Pressable
              onPress={() => setViewMode('list')}
              style={[
                styles.segmentBtn,
                viewMode === 'list' && { backgroundColor: palette.bgSurface },
              ]}>
              <List
                color={viewMode === 'list' ? palette.textPrimary : palette.textSecondary}
                size={15}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.segmentText,
                  { color: viewMode === 'list' ? palette.textPrimary : palette.textSecondary },
                  viewMode === 'list' && styles.segmentTextActive,
                ]}>
                Loans ({activeLoans.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setViewMode('calendar')}
              style={[
                styles.segmentBtn,
                viewMode === 'calendar' && { backgroundColor: palette.bgSurface },
              ]}>
              <Calendar
                color={viewMode === 'calendar' ? palette.textPrimary : palette.textSecondary}
                size={15}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.segmentText,
                  {
                    color:
                      viewMode === 'calendar' ? palette.textPrimary : palette.textSecondary,
                  },
                  viewMode === 'calendar' && styles.segmentTextActive,
                ]}>
                Calendar ({calendarEvents.length})
              </Text>
            </Pressable>
          </View>

          {viewMode === 'calendar' ? (
            <DueDatesCalendar
              events={calendarEvents}
              selectedYear={selectedYear}
              selectedMonthIndex={selectedMonthIndex}
              onPrevMonth={goToPrevMonth}
              onNextMonth={goToNextMonth}
              onMarkPaid={handleCalendarMarkPaid}
            />
          ) : (
            <>
              <LoanHealthScoreCard health={healthBreakdown} />

              {/* Total Debt & Monthly EMI Card */}
              <View
                style={[
                  styles.summaryCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}>
                <View style={styles.summaryCol}>
                  <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                    Remaining debt
                  </Text>
                  <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
                    {formatPaise(totalDebtPaise)}
                  </Text>
                </View>

                <View style={[styles.summaryDivider, { backgroundColor: palette.borderHairline }]} />

                <View style={styles.summaryCol}>
                  <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                    Monthly EMI
                  </Text>
                  <Text style={[styles.summaryValue, { color: palette.brandPrimary }]}>
                    {formatPaise(totalMonthlyEmiPaise)}
                  </Text>
                </View>
              </View>

              {/* Active Loans List */}
              <View style={styles.loansSection}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                    Your loans
                  </Text>
                  <Text style={[styles.sectionSubCount, { color: palette.textSecondary }]}>
                    {activeLoans.length} active
                  </Text>
                </View>

                {loans.length === 0 ? (
                  <View
                    style={[
                      styles.emptyLoansCard,
                      {
                        backgroundColor: palette.bgSurface,
                        borderColor: palette.borderHairline,
                      },
                    ]}>
                    <View style={[styles.emptyIconWrap, { backgroundColor: palette.bgSubtle }]}>
                      <Landmark color={palette.textSecondary} size={24} strokeWidth={1.75} />
                    </View>
                    <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                      No loans added
                    </Text>
                    <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
                      Add your home, auto, gold, or personal loans to track EMIs and plan prepayments.
                    </Text>
                    <Pressable
                      onPress={() => router.push('/loan-form')}
                      style={[styles.emptyAddBtn, { backgroundColor: palette.brandPrimary }]}>
                      <Text style={styles.emptyAddText}>Add first loan</Text>
                    </Pressable>
                  </View>
                ) : (
                  loans.map((loan) => (
                    <LoanCard
                      key={loan.id}
                      loan={loan}
                      onViewSchedule={(l) => setSelectedLoanForSchedule(l)}
                      onOpenPrepay={(l) => setSelectedLoanForPrepay(l)}
                      onMarkPaid={handleMarkLoanPaid}
                      onEdit={(l) => router.push({ pathname: '/loan-form', params: { id: l.id } })}
                    />
                  ))
                )}
              </View>

              {/* Payoff Strategy Guide */}
              {loans.length > 0 ? (
                <View
                  style={[
                    styles.payoffCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderHairline,
                    },
                  ]}>
                  <Text style={[styles.payoffTitle, { color: palette.textPrimary }]}>
                    Smart payoff strategies
                  </Text>

                  <View style={styles.payoffCompareRow}>
                    <View style={styles.payoffCol}>
                      <Text style={[styles.payoffColLabel, { color: palette.textSecondary }]}>
                        Avalanche (save most)
                      </Text>
                      <Text style={[styles.payoffSavingsText, { color: palette.incomePositive }]}>
                        Save {formatPaise(payoffComparison.interestSavedWithAvalanchePaise)}
                      </Text>
                      <Text style={[styles.payoffColSub, { color: palette.textSecondary }]}>
                        {topAvalancheDesc}
                      </Text>
                    </View>

                    <View
                      style={[styles.payoffDivider, { backgroundColor: palette.borderHairline }]}
                    />

                    <View style={styles.payoffCol}>
                      <Text style={[styles.payoffColLabel, { color: palette.textSecondary }]}>
                        Snowball (quick wins)
                      </Text>
                      <Text style={[styles.payoffSnowballText, { color: palette.brandPrimary }]}>
                        Clear small loans first
                      </Text>
                      <Text style={[styles.payoffColSub, { color: palette.textSecondary }]}>
                        Pays off smallest balances first to build momentum
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}
            </>
          )}
        </Animated.View>
      </ScrollView>

      <PrepaymentSimulatorModal
        visible={selectedLoanForPrepay !== null}
        loan={selectedLoanForPrepay}
        onClose={() => setSelectedLoanForPrepay(null)}
        onApplyPrepayment={handleApplyPrepayment}
      />

      <AmortisationModal
        visible={selectedLoanForSchedule !== null}
        loan={selectedLoanForSchedule}
        onClose={() => setSelectedLoanForSchedule(null)}
      />

      <TeslaHudModal
        visible={hudModal.visible}
        title={hudModal.title}
        subtitle={hudModal.subtitle}
        icon={hudModal.icon}
        badge={hudModal.badge}
        accentColor={hudModal.accentColor}
        onClose={() => setHudModal((prev) => ({ ...prev, visible: false }))}
      />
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
    gap: 14,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 13,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  homeBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
  },
  segmentTextActive: {
    fontWeight: '600',
  },
  summaryCard: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  summaryCol: {
    flex: 1,
    gap: 3,
  },
  summaryDivider: {
    width: 1,
    marginHorizontal: 14,
  },
  summaryLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  loansSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubCount: {
    fontSize: 13,
  },
  emptyLoansCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyAddBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyAddText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  payoffCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  payoffTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  payoffCompareRow: {
    flexDirection: 'row',
    gap: 12,
  },
  payoffCol: {
    flex: 1,
    gap: 4,
  },
  payoffDivider: {
    width: 1,
  },
  payoffColLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  payoffSavingsText: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  payoffSnowballText: {
    fontSize: 15,
    fontWeight: '700',
  },
  payoffColSub: {
    fontSize: 12,
    lineHeight: 17,
  },
});
