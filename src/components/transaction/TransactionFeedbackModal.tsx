import { themedStyles, useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotion } from 'react-native-reanimated';
import { MotionSurface, popupIn } from '@/components/ui/Motion';
import React, { useEffect } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { formatPaise } from '@/domain/money/format';
import { TransactionDirection } from '@/domain/types';
import { IncomeVideoReaction } from '@/components/transaction/IncomeVideoReaction';
import { ExpenseVideoReaction } from '@/components/transaction/ExpenseVideoReaction';

interface TransactionFeedbackModalProps {
  visible: boolean;
  direction: TransactionDirection;
  amountPaise: number;
  merchant: string;
  onClose: () => void;
}

export function TransactionFeedbackModal({
  visible,
  direction,
  amountPaise,
  merchant,
  onClose,
}: TransactionFeedbackModalProps) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const { experience } = useAppTheme();
  const close = React.useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  const video = experience.videoReactionsEnabled;
  const isIncome = direction === 'credit';

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      close.current();
    }, video && !reduced ? 2800 : 1450);

    return () => clearTimeout(timer);
  }, [visible, video, reduced]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={onClose}>
      <Pressable onPress={onClose} style={styles.overlay}>
        <MotionSurface
          entering={popupIn}
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.cardContainer,
            isIncome ? styles.cardIncome : styles.cardExpense,
          ]}>
          {/* Top Status Pill */}
          <View
            style={[
              styles.statusPill,
              isIncome ? styles.statusPillIncome : styles.statusPillExpense,
            ]}>
            <View
              style={[
                styles.pulseDot,
                isIncome ? styles.pulseDotIncome : styles.pulseDotExpense,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                isIncome ? styles.statusTextIncome : styles.statusTextExpense,
              ]}>
              {'\u2713  '}{isIncome ? 'Income saved' : 'Expense saved'}
            </Text>
          </View>

          {/* Video Reactions: Income MP4 vs Expense MP4 */}
          {video && !reduced && (
            <View style={styles.gifWrapper}>
              {isIncome ? (
                <IncomeVideoReaction size={175} />
              ) : (
                <ExpenseVideoReaction size={175} />
              )}
            </View>
          )}

          {/* Amount Badge */}
          <Text
            style={[
              styles.amountText,
              isIncome ? styles.amountIncome : styles.amountExpense,
            ]}>
            {isIncome ? '+ ' : '- '}
            {formatPaise(amountPaise, { showPaise: true })}
          </Text>

          {/* Merchant / Description */}
          <Text style={styles.merchantText} numberOfLines={1}>
            {merchant}
          </Text>

          {/* Dismiss Action Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.actionBtn,
              isIncome ? styles.actionBtnIncome : styles.actionBtnExpense,
              pressed && styles.actionBtnPressed,
            ]}>
            <Text style={styles.actionBtnText}>
              Done
            </Text>
          </Pressable>
        </MotionSurface>
      </Pressable>
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: palette.bgSurface,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.8,
    shadowColor: palette.shadowColor,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 16,
    gap: 12,
  },
  cardIncome: {
    borderColor: palette.brandBorder,
    shadowColor: palette.shadowColor,
  },
  cardExpense: {
    borderColor: palette.brandBorder,
    shadowColor: palette.shadowColor,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusPillIncome: {
    backgroundColor: palette.brandSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  statusPillExpense: {
    backgroundColor: palette.alertSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pulseDotIncome: {
    backgroundColor: palette.brandPrimary,
  },
  pulseDotExpense: {
    backgroundColor: palette.alertCrimson,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusTextIncome: {
    color: palette.incomePositive,
  },
  statusTextExpense: {
    color: palette.textPrimary,
  },
  gifWrapper: {
    width: 170,
    height: 170,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: palette.borderHairline,
    marginVertical: 4,
  },
  gifImage: {
    width: '100%',
    height: '100%',
  },
  amountText: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  amountIncome: {
    color: palette.incomePositive,
    textShadowColor: 'rgba(0, 230, 118, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  amountExpense: {
    color: palette.textPrimary,
    textShadowColor: 'rgba(255, 59, 48, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  merchantText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: palette.textSecondary,
    marginTop: -4,
  },
  actionBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  actionBtnIncome: {
    backgroundColor: palette.brandPrimary,
    shadowColor: palette.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  actionBtnExpense: {
    backgroundColor: palette.brandPrimary,
    shadowColor: palette.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  actionBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  actionBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: palette.textInverse,
    letterSpacing: 0.4,
  },
}));
