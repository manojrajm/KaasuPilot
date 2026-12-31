import Animated from 'react-native-reanimated';
import { useAmbientCanvas } from '@/components/ui/AmbientCanvas';
import { TabPage, useStage } from '@/components/ui/Presentation';
import React, { useEffect, useMemo, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Search, X } from 'lucide-react-native';

import { useTransactions } from '@/hooks/useTransactions';
import { useAccounts } from '@/hooks/useAccounts';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AddTransactionModal } from '@/components/transaction/AddTransactionModal';
import { TransactionDetailModal } from '@/components/transaction/TransactionDetailModal';
import {
  DateFilterBar,
  DateFilterRange,
  computeFilterRange,
} from '@/components/transaction/DateFilterBar';
import { SpendingDonutCard } from '@/components/transaction/SpendingDonutCard';
import { DailyTransactionGroup } from '@/components/transaction/DailyTransactionGroup';
import { CashflowHeatmapCard } from '@/components/telemetry/CashflowHeatmapCard';
import { useCategories } from '@/hooks/useCategories';
import { formatPaise } from '@/domain/money/format';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { Transaction } from '@/domain/types';

export default function TransactionsScreen() {
  const ambient = useAmbientCanvas('activity');
  const safeAreaInsets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const { byId: accountsById } = useAccounts();
  const { expenseCategories, incomeCategories, allCategories } = useCategories();
  const stage = useStage();
  const [showAddModal, setShowAddModal] = useState(false);
  const [originY, setOriginY] = useState<number>();
  const [selectedDetailTx, setSelectedDetailTx] = useState<Transaction | null>(null);
  const [activityTab, setActivityTab] = useState<'list' | 'calendar'>('list');

  const [dateFilter, setDateFilter] = useState<DateFilterRange>(() =>
    computeFilterRange('this_month')
  );
  const [donutMode, setDonutMode] = useState<'debit' | 'credit'>('debit');

  const {
    transactions,
    filters,
    setDirectionFilter,
    setSearchQuery,
    setCategoryFilter,
    setDateRange,
    addTransaction,
    deleteTransaction,
  } = useTransactions();

  useEffect(() => {
    const initial = computeFilterRange('this_month');
    setDateRange(initial.startDate, initial.endDate);
  }, [setDateRange]);

  const handleFilterRangeChange = (newRange: DateFilterRange) => {
    setDateFilter(newRange);
    setDateRange(newRange.startDate, newRange.endDate);
  };

  const groupedTransactionList = useMemo(() => {
    const map = new Map<
      string,
      { dateTimestamp: number; dateTitle: string; items: Transaction[] }
    >();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.txnDate);
      const dateKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}-${String(txDate.getDate()).padStart(2, '0')}`;

      const dayStart = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate(), 0, 0, 0);
      const timestamp = dayStart.getTime();

      let dateTitle = dayStart.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      if (timestamp === today.getTime()) {
        dateTitle = `Today, ${dayStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
      } else if (timestamp === yesterday.getTime()) {
        dateTitle = `Yesterday, ${dayStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
      }

      if (!map.has(dateKey)) {
        map.set(dateKey, {
          dateTimestamp: timestamp,
          dateTitle,
          items: [],
        });
      }

      map.get(dateKey)!.items.push(tx);
    });

    return Array.from(map.values()).sort((a, b) => b.dateTimestamp - a.dateTimestamp);
  }, [transactions]);

  const periodTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach((tx) => {
      if ((tx.entryKind ?? 'standard') !== 'standard') return;
      if (tx.direction === 'debit') {
        expense += tx.amountPaise;
      } else {
        income += tx.amountPaise;
      }
    });
    return {
      totalIncomePaise: income,
      totalExpensePaise: expense,
      netPaise: income - expense,
      count: transactions.length,
    };
  }, [transactions]);

  const visibleCategories = useMemo(() => {
    if (filters.direction === 'credit') return incomeCategories;
    if (filters.direction === 'debit') return expenseCategories;
    return allCategories;
  }, [filters.direction, incomeCategories, expenseCategories, allCategories]);

  const handleSelectDirection = (dir: 'all' | 'debit' | 'credit') => {
    setDirectionFilter(dir);
    if (dir === 'debit' || dir === 'credit') {
      setDonutMode(dir);
    }
    if (filters.categoryId) {
      const isValid =
        dir === 'credit'
          ? incomeCategories.some((c) => c.id === filters.categoryId)
          : dir === 'debit'
          ? expenseCategories.some((c) => c.id === filters.categoryId)
          : true;
      if (!isValid) setCategoryFilter(undefined);
    }
  };

  return (
    <TabPage index={1} style={[styles.screenContainer, { backgroundColor: palette.bgCanvas }]} onTouchStart={ambient.onTouchStart}>
      {ambient.background}
      <AddTransactionModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={async (data) => {
          await addTransaction({
            ...data,
            txnDate: new Date().toISOString(),
            source: 'manual',
            status: 'confirmed',
          });
        }}
      />

      <TransactionDetailModal
        visible={selectedDetailTx !== null}
        originY={originY}
        transaction={selectedDetailTx}
        onClose={() => setSelectedDetailTx(null)}
        onDelete={(id) => {
          deleteTransaction(id);
          setSelectedDetailTx(null);
        }}
      />

      <Animated.ScrollView onScroll={ambient.onScroll} scrollEventThrottle={16}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(safeAreaInsets.top, Spacing.three),
            paddingBottom: safeAreaInsets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
        bounces={true}>
        <View style={styles.contentWrapper}>
          {/* Header */}
          <View style={styles.headerBar}>
            <View style={{ gap: 2, flex: 1 }}>
              <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
                Activity
              </Text>
              <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
                {periodTotals.count} {periodTotals.count === 1 ? 'entry' : 'entries'} in {dateFilter.scopeLabel}
              </Text>
            </View>

            <Pressable
              onPress={(event) => { stage.remember(event); setShowAddModal(true); }}
              style={({ pressed }) => [
                styles.addBtn,
                { backgroundColor: palette.brandPrimary },
                pressed && styles.pressed,
              ]}>
              <Plus color={palette.textInverse} size={16} strokeWidth={2.4} />
              <Text style={[styles.addBtnText, { color: palette.textInverse }]}>Add</Text>
            </Pressable>
          </View>

          {/* View Switcher: List vs Spending Calendar Heatmap */}
          <View style={[styles.viewSegmented, { backgroundColor: palette.bgSubtle }]}>
            <Pressable
              onPress={() => setActivityTab('list')}
              style={[
                styles.viewSegBtn,
                activityTab === 'list' && { backgroundColor: palette.bgSurface },
              ]}>
              <Text
                style={[
                  styles.viewSegText,
                  { color: activityTab === 'list' ? palette.textPrimary : palette.textSecondary },
                  activityTab === 'list' && styles.viewSegTextActive,
                ]}>
                Transactions
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActivityTab('calendar')}
              style={[
                styles.viewSegBtn,
                activityTab === 'calendar' && { backgroundColor: palette.bgSurface },
              ]}>
              <Text
                style={[
                  styles.viewSegText,
                  {
                    color:
                      activityTab === 'calendar' ? palette.textPrimary : palette.textSecondary,
                  },
                  activityTab === 'calendar' && styles.viewSegTextActive,
                ]}>
                Calendar map
              </Text>
            </Pressable>
          </View>

          {activityTab === 'calendar' ? (
            <CashflowHeatmapCard />
          ) : (
            <>

          {/* Search Input */}
          <View
            style={[
              styles.searchContainer,
              {
                backgroundColor: palette.bgSurface,
                borderColor: palette.borderHairline,
              },
            ]}>
            <Search color={palette.textSecondary} size={17} strokeWidth={2} />
            <TextInput
              value={filters.searchQuery || ''}
              onChangeText={setSearchQuery}
              placeholder="Search merchants or notes..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
            {filters.searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <X color={palette.textSecondary} size={16} strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>

          {/* Date Filter Bar */}
          <DateFilterBar currentFilter={dateFilter} onFilterChange={handleFilterRangeChange} />

          {/* Spending Distribution Donut */}
          <SpendingDonutCard
            transactions={transactions}
            selectedCategoryId={filters.categoryId}
            onSelectCategory={setCategoryFilter}
            periodLabel={dateFilter.scopeLabel}
            mode={donutMode}
            onToggleMode={(newMode) => {
              setDonutMode(newMode);
              if (filters.direction !== 'all' && filters.direction !== newMode) {
                setDirectionFilter(newMode);
              }
            }}
          />

          {/* Period Totals Summary Strip */}
          <View
            style={[
              styles.periodSummaryCard,
              {
                backgroundColor: palette.bgSurface,
                borderColor: palette.borderHairline,
              },
            ]}>
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Money in
              </Text>
              <Text style={[styles.summaryValue, { color: palette.incomePositive }]}>
                +{formatPaise(periodTotals.totalIncomePaise)}
              </Text>
            </View>

            <View style={[styles.summaryDivider, { backgroundColor: palette.borderHairline }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Money out
              </Text>
              <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
                -{formatPaise(periodTotals.totalExpensePaise)}
              </Text>
            </View>

            <View style={[styles.summaryDivider, { backgroundColor: palette.borderHairline }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Net flow
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  {
                    color:
                      periodTotals.netPaise >= 0
                        ? palette.brandPrimary
                        : palette.alertCrimson,
                  },
                ]}>
                {periodTotals.netPaise >= 0 ? '+' : '-'}
                {formatPaise(Math.abs(periodTotals.netPaise))}
              </Text>
            </View>
          </View>

          {/* Direction Filter Pills */}
          <View style={styles.filterPillsRow}>
            {(['all', 'debit', 'credit'] as const).map((dir) => {
              const isSelected = filters.direction === dir;
              const label =
                dir === 'all' ? 'All' : dir === 'debit' ? 'Spent' : 'Received';

              return (
                <Pressable
                  key={dir}
                  onPress={() => handleSelectDirection(dir)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: isSelected ? palette.brandSoft : palette.bgSurface,
                      borderColor: isSelected ? palette.brandPrimary : palette.borderHairline,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: isSelected ? palette.brandPrimary : palette.textSecondary },
                      isSelected && styles.filterPillTextSelected,
                    ]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Category Quick Filter Chips */}
          <ScrollView
            horizontal
            nestedScrollEnabled={true}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryFilterScroll}>
            <Pressable
              onPress={() => setCategoryFilter(undefined)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: !filters.categoryId
                    ? palette.brandSoft
                    : palette.bgSurface,
                  borderColor: !filters.categoryId
                    ? palette.brandPrimary
                    : palette.borderHairline,
                },
              ]}>
              <Text
                style={[
                  styles.categoryChipText,
                  {
                    color: !filters.categoryId
                      ? palette.brandPrimary
                      : palette.textSecondary,
                  },
                  !filters.categoryId && styles.categoryChipTextSelected,
                ]}>
                All ({visibleCategories.length})
              </Text>
            </Pressable>

            {visibleCategories.map((cat) => {
              const isSelected = filters.categoryId === cat.id;

              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryFilter(isSelected ? undefined : cat.id)}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected ? palette.brandSoft : palette.bgSurface,
                      borderColor: isSelected ? palette.brandPrimary : palette.borderHairline,
                    },
                  ]}>
                  <Text style={styles.categoryChipEmoji}>{cat.emoji}</Text>
                  <Text
                    style={[
                      styles.categoryChipText,
                      {
                        color: isSelected ? palette.brandPrimary : palette.textSecondary,
                      },
                      isSelected && styles.categoryChipTextSelected,
                    ]}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Grouped Transactions */}
          {transactions.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
              ]}>
              <View style={[styles.emptyIconWrap, { backgroundColor: palette.bgSubtle }]}>
                <Search color={palette.textSecondary} size={22} strokeWidth={1.75} />
              </View>
              <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                No transactions found
              </Text>
              <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
                No entries match your search or selected dates ({dateFilter.scopeLabel}).
              </Text>
              <Pressable
                onPress={(event) => { stage.remember(event); setShowAddModal(true); }}
                style={[styles.emptyAddBtn, { backgroundColor: palette.brandPrimary }]}>
                <Text style={styles.emptyAddBtnText}>Add transaction</Text>
              </Pressable>
            </View>
          ) : (
            groupedTransactionList.map((group) => (
              <DailyTransactionGroup
                key={group.dateTitle}
                dateTitle={group.dateTitle}
                transactions={group.items}
                accountsById={accountsById}
                onPressTransaction={(tx, y) => {
                  setOriginY(y);
                  setSelectedDetailTx(tx);
                }}
              />
            ))
          )}
            </>
          )}
        </View>
      </Animated.ScrollView>
    </TabPage>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 28,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 13,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  viewSegmented: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  viewSegBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  viewSegText: {
    fontSize: 13,
    fontWeight: '500',
  },
  viewSegTextActive: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  periodSummaryCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryDivider: {
    width: 1,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '500',
  },
  filterPillTextSelected: {
    fontWeight: '600',
  },
  categoryFilterScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryChipEmoji: {
    fontSize: 13,
  },
  categoryChipText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    fontWeight: '600',
  },
  emptyContainer: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtitle: {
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
  emptyAddBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
