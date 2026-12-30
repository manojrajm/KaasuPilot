import React, { useMemo } from 'react';
import { Text } from '@/components/ui/Typography';
import { StyleSheet, View } from 'react-native';

import { TransactionCard } from '@/components/transaction/TransactionCard';
import { formatPaise } from '@/domain/money/format';
import { Account, Transaction } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface DailyTransactionGroupProps {
  dateTitle: string;
  transactions: Transaction[];
  accountsById: Record<string, Account>;
  onPressTransaction: (tx: Transaction, originY: number) => void;
}

export function DailyTransactionGroup({
  dateTitle,
  transactions,
  accountsById,
  onPressTransaction,
}: DailyTransactionGroupProps) {
  const { palette } = useAppTheme();

  const { totalExpensePaise, totalIncomePaise, netPaise } = useMemo(() => {
    let expense = 0;
    let income = 0;
    transactions.forEach((tx) => {
      if (tx.direction === 'debit') {
        expense += tx.amountPaise;
      } else {
        income += tx.amountPaise;
      }
    });
    return {
      totalExpensePaise: expense,
      totalIncomePaise: income,
      netPaise: income - expense,
    };
  }, [transactions]);

  return (
    <View style={styles.groupContainer}>
      <View style={styles.headerRow}>
        <Text style={[styles.dateTitle, { color: palette.textSecondary }]}>
          {dateTitle}
        </Text>
        <Text
          style={[
            styles.dayTotalText,
            {
              color:
                netPaise > 0
                  ? palette.incomePositive
                  : netPaise < 0
                  ? palette.textPrimary
                  : palette.textSecondary,
            },
          ]}>
          {netPaise < 0
            ? `-${formatPaise(totalExpensePaise)}`
            : netPaise > 0
            ? `+${formatPaise(totalIncomePaise)}`
            : '₹0'}
        </Text>
      </View>

      <View
        style={[
          styles.groupedCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
            shadowColor: palette.shadowColor,
          },
        ]}>
        {transactions.map((tx, idx) => (
          <TransactionCard
            key={tx.id}
            transaction={tx}
            accountName={accountsById[tx.accountId]?.name}
            onPress={(originY) => onPressTransaction(tx, originY)}
            isLastInGroup={idx === transactions.length - 1}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupContainer: {
    gap: 8,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  dateTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  dayTotalText: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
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
});
