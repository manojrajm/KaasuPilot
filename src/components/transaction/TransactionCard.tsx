import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';

import { Category3DIcon } from '@/components/ui/Category3DIcon';
import { DEFAULT_CATEGORIES } from '@/data/seed/defaultCategories';
import { formatPaise } from '@/domain/money/format';
import { Transaction } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCategories } from '@/hooks/useCategories';

interface TransactionCardProps {
  transaction: Transaction;
  accountName?: string;
  onPress?: (originY: number) => void;
  onDelete?: () => void;
  isLastInGroup?: boolean;
}

export function TransactionCard({
  transaction,
  accountName,
  onPress,
  isLastInGroup = false,
}: TransactionCardProps) {
  const { palette } = useAppTheme();
  const { byId: categoriesById } = useCategories();
  const category = categoriesById[transaction.categoryId] || DEFAULT_CATEGORIES[0];

  const isCredit = transaction.direction === 'credit';
  const entryKind = transaction.entryKind ?? 'standard';
  const amountPrefix = isCredit ? '+ ' : '- ';
  const amountColor =
    entryKind === 'split_receivable' || entryKind === 'split_settlement'
      ? palette.brandPrimary
      : isCredit
      ? palette.incomePositive
      : palette.textPrimary;

  const d = new Date(transaction.txnDate);
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <Pressable
        onPress={(event) => onPress?.(event.nativeEvent.pageY)}
        style={({ pressed }) => [
          styles.rowContainer,
          pressed && { backgroundColor: palette.bgSubtle },
        ]}>
        <View style={styles.leftRow}>
          <Category3DIcon
            emoji={category.emoji}
            color={category.color}
            gradientColors={category.gradientColors}
            size={40}
          />

          <View style={styles.metaContainer}>
            <Text
              style={[styles.merchantText, { color: palette.textPrimary }]}
              numberOfLines={1}>
              {transaction.merchant}
            </Text>
            <Text
              style={[styles.subInfoText, { color: palette.textSecondary }]}
              numberOfLines={1}>
              {entryKind === 'split_receivable'
                ? 'Friends owe you'
                : entryKind === 'split_settlement'
                ? 'Split repayment'
                : category.name}
              {accountName ? ` • ${accountName}` : ''} • {timeStr}
            </Text>
            {transaction.note ? (
              <Text
                style={[styles.noteText, { color: palette.textMuted }]}
                numberOfLines={1}>
                {transaction.note}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.rightAmountContainer}>
          <Text style={[styles.amountText, { color: amountColor }]}>
            {amountPrefix}
            {formatPaise(transaction.amountPaise, { showPaise: true })}
          </Text>

          {transaction.taxTag ? (
            <View style={[styles.taxBadge, { backgroundColor: palette.brandSoft }]}>
              <Text style={[styles.taxBadgeText, { color: palette.brandPrimary }]}>
                {transaction.taxTag}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>

      {!isLastInGroup ? (
        <View
          style={[
            styles.rowDivider,
            { backgroundColor: palette.borderHairline },
          ]}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    minHeight: 68,
    paddingHorizontal: 14,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  metaContainer: {
    flex: 1,
    gap: 2,
  },
  merchantText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  subInfoText: {
    fontSize: 13,
  },
  noteText: {
    fontSize: 12,
    marginTop: 1,
  },
  rightAmountContainer: {
    maxWidth: '48%',
    alignItems: 'flex-end',
    gap: 4,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  taxBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  taxBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
});
