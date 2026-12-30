import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, Wallet } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { TransactionItem } from '@/hooks/useHomeDashboard';
import { useAppTheme } from '@/hooks/useAppTheme';

interface RecentTransactionsFeedProps {
  transactions: TransactionItem[];
  onPressViewAll?: () => void;
  onPressTransaction?: (tx: TransactionItem, originY: number) => void;
}

export function RecentTransactionsFeed({
  transactions,
  onPressViewAll,
  onPressTransaction,
}: RecentTransactionsFeedProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.feedHeader}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Recent transactions
        </Text>
        <Pressable onPress={onPressViewAll} hitSlop={10} style={styles.seeAllBtn}>
          <Text style={[styles.seeAllText, { color: palette.brandPrimary }]}>
            See all ({transactions.length})
          </Text>
          <ChevronRight color={palette.brandPrimary} size={14} strokeWidth={2.2} />
        </Pressable>
      </View>

      {/* Empty State */}
      {transactions.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
            },
          ]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: palette.bgSubtle }]}>
            <Wallet color={palette.textSecondary} size={22} strokeWidth={1.75} />
          </View>
          <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
            No transactions yet
          </Text>
          <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
            Tap + below to add an expense, or review bank SMS alerts automatically.
          </Text>
        </View>
      ) : (
        /* Grouped Card List with Hairline Dividers (Apple Wallet / Amazon style) */
        <View
          style={[
            styles.groupedCard,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
              shadowColor: palette.shadowColor,
            },
          ]}>
          {transactions.map((tx, idx) => {
            const isCredit = tx.direction === 'credit';
            const isSplitEntry = tx.entryKind !== 'standard';
            const amountSign = isCredit ? '+ ' : '- ';
            const amountColor = isSplitEntry
              ? palette.brandPrimary
              : isCredit
              ? palette.incomePositive
              : palette.textPrimary;
            const isLast = idx === transactions.length - 1;

            return (
              <React.Fragment key={tx.id}>
                <Pressable
                  onPress={(event) => onPressTransaction?.(tx, event.nativeEvent.pageY)}
                  style={({ pressed }) => [
                    styles.txRow,
                    pressed && { backgroundColor: palette.bgSubtle },
                  ]}>
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: isCredit
                          ? palette.incomeSoft
                          : palette.bgSubtle,
                      },
                    ]}>
                    <Text style={styles.categoryEmoji}>{tx.icon}</Text>
                  </View>

                  <View style={styles.txMeta}>
                    <Text
                      style={[styles.merchantName, { color: palette.textPrimary }]}
                      numberOfLines={1}>
                      {tx.merchant}
                    </Text>
                    <Text
                      style={[styles.subMetaText, { color: palette.textSecondary }]}
                      numberOfLines={1}>
                      {tx.category} • {tx.dateStr}
                    </Text>
                  </View>

                  <Text style={[styles.txAmount, { color: amountColor }]}>
                    {amountSign}
                    {formatPaise(tx.amountPaise, { showPaise: true })}
                  </Text>
                </Pressable>

                {!isLast ? (
                  <View
                    style={[
                      styles.rowDivider,
                      { backgroundColor: palette.borderHairline },
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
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
    fontSize: 15,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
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
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: {
    fontSize: 18,
  },
  txMeta: {
    flex: 1,
    gap: 2,
  },
  merchantName: {
    fontSize: 15,
    fontWeight: '600',
  },
  subMetaText: {
    fontSize: 12.5,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
});
