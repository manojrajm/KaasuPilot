import { MotionButton } from '@/components/ui/Motion';
import { themedStyles } from '@/hooks/useAppTheme';
import { useReducedMotion } from 'react-native-reanimated';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Animated,
  useWindowDimensions,
  ScrollView,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SplitExistingTxnModal } from '@/components/split/SplitExistingTxnModal';
import { Category3DIcon } from '@/components/ui/Category3DIcon';
import { DEFAULT_CATEGORIES } from '@/data/seed/defaultCategories';
import { useCategories } from '@/hooks/useCategories';
import { formatPaise } from '@/domain/money/format';
import { Transaction } from '@/domain/types';
import { useAccounts } from '@/hooks/useAccounts';

interface TransactionDetailModalProps {
  originY?: number;
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function TransactionDetailModal({
  originY,
  visible,
  transaction,
  onClose,
  onDelete,
}: TransactionDetailModalProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { byId: accountsById } = useAccounts();
  const { byId: categoriesById } = useCategories();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);

  const [sheetHeight, setSheetHeight] = useState(0);
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const [depth] = useState(() => new Animated.Value(1));

  React.useEffect(() => {
    if (!visible) {
      progress.setValue(0);
      return;
    }
    const entry = Animated.timing(progress, {
      toValue: 1, duration: reduced ? 0 : 280, useNativeDriver: true,
    });
    entry.start();
    return () => entry.stop();
  }, [visible, reduced, progress]);

  React.useEffect(() => {
    const scale = Animated.timing(depth, {
      toValue: showSplitModal ? 0.96 : 1, duration: reduced ? 0 : 160, useNativeDriver: true,
    });
    scale.start();
    return () => scale.stop();
  }, [showSplitModal, reduced, depth]);

  if (!visible || !transaction) return null;

  const isIncome = transaction.direction === 'credit';
  const canSplit = !isIncome && (transaction.entryKind ?? 'standard') === 'standard';
  const category =
    categoriesById[transaction.categoryId] ||
    DEFAULT_CATEGORIES[0];
  const accountName =
    accountsById[transaction.accountId]?.name || 'Ledger Account';

  const formattedDate = new Date(transaction.txnDate).toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = new Date(transaction.txnDate).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleDelete = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    onDelete(transaction.id);
    setConfirmingDelete(false);
    onClose();
  };

  const handleClose = () => {
    Animated.timing(progress, {
      toValue: 0, duration: reduced ? 0 : 210, useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setConfirmingDelete(false);
        onClose();
      }
    });
  };

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [originY == null ? 48 : originY - (height - sheetHeight + 58), 0],
  });
  const scale = Animated.multiply(depth, progress.interpolate({
    inputRange: [0, 1], outputRange: [0.94, 1],
  }));

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={handleClose}>
      <Animated.View style={[styles.modalOverlay, { opacity: progress }]}>
        <Pressable onPress={handleClose} style={StyleSheet.absoluteFill} accessible={false} />
        <Animated.View
          onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)}
          style={[styles.sheet, {
            paddingBottom: Math.max(insets.bottom, 16),
            transform: reduced ? [] : [{ translateY }, { scale }],
          }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Category3DIcon emoji={category.emoji} color={category.color}
              gradientColors={category.gradientColors} size={44} />
            <View style={styles.name}>
              <Text style={styles.title} numberOfLines={2}>{transaction.merchant}</Text>
              <Text style={styles.label}>{category.name}</Text>
            </View>
            <Text adjustsFontSizeToFit numberOfLines={1}
              style={[styles.amount, isIncome && styles.income]}>
              {isIncome ? '+ ' : '- '}{formatPaise(transaction.amountPaise, { showPaise: true })}
            </Text>
            <MotionButton accessibilityLabel="Close" onPress={handleClose} style={styles.close}>
              <Text style={styles.title}>{'\u00d7'}</Text>
            </MotionButton>
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <Animated.View style={[styles.fields, { opacity: progress.interpolate({
              inputRange: [0, 0.55, 1], outputRange: [0, 0, 1],
            }) }]}>
              {[
                ['Date', formattedDate + ' at ' + formattedTime],
                ['Account', accountName],
                ['Status', transaction.status === 'pending_review' ? 'Pending review' : transaction.status],
                ['Note', transaction.note],
                ['Tax deduction', transaction.taxTag ? 'Section ' + transaction.taxTag : null],
              ].map(([label, value]) => value ? (
                <View key={label} style={styles.row}>
                  <Text style={styles.label}>{label}</Text>
                  <Text style={styles.value}>{value}</Text>
                </View>
              ) : null)}
            </Animated.View>
            {canSplit && !confirmingDelete && (
              <MotionButton onPress={() => setShowSplitModal(true)} style={styles.primary}>
                <Text style={styles.primaryText}>Split with friends</Text>
              </MotionButton>
            )}
            {confirmingDelete && (
              <Text accessibilityLiveRegion="polite" style={styles.title}>Delete this entry?</Text>
            )}
            <View style={styles.actions}>
              <MotionButton onPress={confirmingDelete ? () => setConfirmingDelete(false) : handleClose}
                style={styles.secondary}>
                <Text style={styles.label}>{confirmingDelete ? 'Cancel' : 'Close'}</Text>
              </MotionButton>
              <MotionButton onPress={handleDelete} style={[styles.secondary, styles.danger]}>
                <Text style={styles.dangerText}>{confirmingDelete ? 'Delete entry' : 'Delete'}</Text>
              </MotionButton>
            </View>
          </ScrollView>
        </Animated.View>
      </Animated.View>

      <SplitExistingTxnModal
        nested
        visible={showSplitModal}
        transaction={transaction}
        accountName={accountName}
        onClose={() => setShowSplitModal(false)}
        onSplitComplete={() => {
          setShowSplitModal(false);
          onClose();
        }}
      />
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  modalOverlay: {
    flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: palette.bgModalOverlay,
  },
  sheet: {
    width: '100%', maxWidth: 560, maxHeight: '88%', backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2, alignSelf: 'center',
    backgroundColor: palette.borderStrong, marginTop: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 10 },
  name: { flex: 1, gap: 3 },
  title: { fontSize: 17, fontWeight: '600', color: palette.textPrimary },
  label: { fontSize: 14, lineHeight: 22, color: palette.textSecondary },
  amount: {
    fontSize: 19, fontWeight: '600', fontVariant: ['tabular-nums'],
    maxWidth: '40%', color: palette.textPrimary,
  },
  income: { color: palette.incomePositive },
  close: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, gap: 12, paddingBottom: 8 },
  fields: { marginBottom: 8 },
  row: {
    flexDirection: 'row', gap: 16, alignItems: 'baseline', paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.borderHairline,
  },
  value: { flex: 1, textAlign: 'right', color: palette.textPrimary, fontSize: 15, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 12 },
  primary: {
    borderRadius: 16, minHeight: 52, alignItems: 'center', justifyContent: 'center',
    backgroundColor: palette.brandPrimary,
  },
  primaryText: { color: palette.textInverse, fontSize: 16, fontWeight: '600' },
  secondary: {
    flex: 1, backgroundColor: palette.bgSubtle, minHeight: 48, padding: 10,
    alignItems: 'center', justifyContent: 'center', borderRadius: 14,
  },
  danger: { backgroundColor: palette.alertSoft },
  dangerText: { color: palette.alertCrimson, fontSize: 14, fontWeight: '600' },
}));
