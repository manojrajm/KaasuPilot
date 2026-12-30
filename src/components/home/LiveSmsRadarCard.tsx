import { usePageTurn } from '@/components/ui/Motion';
import Animated from 'react-native-reanimated';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Link2,
  Pencil,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { findBestSplitMatch, MatchableDebtor } from '@/domain/split/splitMath';
import { Account, Transaction } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCategories } from '@/hooks/useCategories';
import { OpenDebtorItem } from '@/hooks/useSplits';
import { smsIngestionService } from '@/services/smsIngestion';

interface LiveSmsRadarCardProps {
  pendingTransactions: Transaction[];
  accountsById: Record<string, Account>;
  accounts?: Account[];
  openDebtors?: OpenDebtorItem[];
  onConfirm: (txId: string) => Promise<void>;
  onDismiss: (txId: string) => Promise<void>;
  onOpenEditModal?: (tx: Transaction) => void;
  onSplitSms?: (tx: Transaction) => void;
  onLinkCreditSms?: (tx: Transaction) => void;
  onOpenFullInbox?: () => void;
}

export function LiveSmsRadarCard({
  pendingTransactions,
  accountsById,
  accounts = [],
  openDebtors = [],
  onConfirm,
  onDismiss,
  onOpenEditModal,
  onSplitSms,
  onLinkCreditSms,
  onOpenFullInbox,
}: LiveSmsRadarCardProps) {
  const { palette, experience } = useAppTheme();
  const { expenseCategories, incomeCategories, byId: categoriesById } = useCategories();
  const page = usePageTurn();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const count = pendingTransactions.length;
  const safeIndex = count > 0 ? Math.min(currentIndex, count - 1) : 0;

  const handleSimulate = async () => {
    try {
      if (experience.hapticsEnabled && Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const samples = smsIngestionService.getSampleSms(accounts);
      if (samples.length > 0) {
        await smsIngestionService.ingestSms(samples[0]);
      }
    } catch (err) {
      console.warn('Sample SMS error:', err);
    }
  };

  if (count === 0) {
    return (
      <Pressable
        onPress={onOpenFullInbox}
        style={({ pressed }) => [
          styles.idleCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
          },
          pressed && styles.pressed,
        ]}>
        <View style={styles.idleLeft}>
          <View style={[styles.idleIconWrap, { backgroundColor: palette.incomeSoft }]}>
            <ShieldCheck color={palette.incomePositive} size={18} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.idleTitle, { color: palette.textPrimary }]}>
              Bank SMS sync
            </Text>
            <Text style={[styles.idleSub, { color: palette.textSecondary }]}>
              All bank alerts reviewed
            </Text>
          </View>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            handleSimulate();
          }}
          style={[styles.sampleBtn, { backgroundColor: palette.bgSubtle }]}>
          <Text style={[styles.sampleBtnText, { color: palette.textSecondary }]}>
            Test SMS
          </Text>
        </Pressable>
      </Pressable>
    );
  }

  const activeTx = pendingTransactions[safeIndex] || pendingTransactions[0];
  const isCredit = activeTx.direction === 'credit';
  const account = accountsById[activeTx.accountId];

  const allCategories = isCredit ? incomeCategories : expenseCategories;
  const categoryMeta =
    categoriesById[activeTx.categoryId] ||
    allCategories.find((c) => c.id === activeTx.categoryId);
  const categoryEmoji = categoryMeta?.emoji || (isCredit ? '₹' : '•');
  const categoryName = categoryMeta?.name || 'Transaction';
  const isUnmatched = activeTx.note?.includes('[UNMATCHED:');

  const matchables: MatchableDebtor[] =
    isCredit && openDebtors.length > 0
      ? openDebtors.map((item) => ({
          debtorId: item.debtor.id,
          friendName: item.debtor.friendName,
          splitTitle: item.split.title,
          remainingPaise: item.remainingPaise,
          createdAt: item.debtor.createdAt,
        }))
      : [];

  const smartMatch =
    isCredit && matchables.length > 0
      ? findBestSplitMatch(activeTx.amountPaise, activeTx.merchant, matchables)
      : null;

  const handleNext = () => {
    if (safeIndex < count - 1) {
      if (experience.hapticsEnabled && Platform.OS !== 'web') Haptics.selectionAsync();
      page.turn(1);
      setCurrentIndex(safeIndex + 1);
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      if (experience.hapticsEnabled && Platform.OS !== 'web') Haptics.selectionAsync();
      page.turn(-1);
      setCurrentIndex(safeIndex - 1);
    }
  };

  const handle1TapConfirm = async () => {
    try {
      setConfirmingId(activeTx.id);
      await onConfirm(activeTx.id);
      if (count > 1) page.turn(1);
      if (experience.hapticsEnabled && Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err) {
      console.warn('Confirm error:', err);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleDismiss = async () => {
    try {
      if (experience.hapticsEnabled && Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await onDismiss(activeTx.id);
      if (count > 1) page.turn(1);
    } catch (err) {
      console.warn('Dismiss error:', err);
    }
  };

  return (
    <View
      style={[
        styles.reviewCard,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.brandBorder,
          shadowColor: palette.shadowColor,
        },
      ]}>
      {/* Header */}
      <View style={styles.reviewHeader}>
        <View style={styles.headerLeft}>
          <Text style={[styles.reviewTitle, { color: palette.textPrimary }]}>
            Review bank alert
          </Text>
          <View style={[styles.countPill, { backgroundColor: palette.brandSoft }]}>
            <Text style={[styles.countPillText, { color: palette.brandPrimary }]}>
              {count > 1 ? `${safeIndex + 1} of ${count}` : '1 new'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {count > 1 ? (
            <View style={styles.stepper}>
              <Pressable
                onPress={handlePrev}
                disabled={safeIndex === 0}
                style={[
                  styles.stepBtn,
                  { backgroundColor: palette.bgSubtle },
                  safeIndex === 0 && styles.disabledBtn,
                ]}>
                <ChevronLeft color={palette.textPrimary} size={15} strokeWidth={2} />
              </Pressable>
              <Pressable
                onPress={handleNext}
                disabled={safeIndex === count - 1}
                style={[
                  styles.stepBtn,
                  { backgroundColor: palette.bgSubtle },
                  safeIndex === count - 1 && styles.disabledBtn,
                ]}>
                <ChevronRight color={palette.textPrimary} size={15} strokeWidth={2} />
              </Pressable>
            </View>
          ) : null}

          <Pressable onPress={onOpenFullInbox} hitSlop={8}>
            <Text style={[styles.seeAllText, { color: palette.brandPrimary }]}>
              All SMS ›
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Account Pill */}
      <View style={styles.metaRow}>
        <View
          style={[
            styles.accountPill,
            { backgroundColor: isUnmatched ? palette.cautionSoft : palette.bgSubtle },
          ]}>
          <Landmark
            color={isUnmatched ? palette.cautionAmber : palette.textSecondary}
            size={12}
            strokeWidth={2}
          />
          <Text
            style={[
              styles.accountPillText,
              { color: isUnmatched ? palette.cautionAmber : palette.textSecondary },
            ]}>
            {isUnmatched
              ? 'Unmatched account'
              : `${account?.name ?? 'Bank Account'}${account?.lastFourDigits ? ` ••${account.lastFourDigits}` : ''}`}
          </Text>
        </View>
        <Text style={[styles.timeText, { color: palette.textMuted }]}>From SMS</Text>
      </View>

      {/* Merchant & Amount */}
      <Animated.View style={[styles.heroRow, page.style]}>
        <View style={styles.merchantSection}>
          <View style={[styles.catIconBox, { backgroundColor: palette.bgSubtle }]}>
            <Text style={styles.catEmoji}>{categoryEmoji}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={[styles.merchantName, { color: palette.textPrimary }]}
              numberOfLines={1}>
              {activeTx.merchant || 'Bank transaction'}
            </Text>
            <Text style={[styles.categorySub, { color: palette.textSecondary }]}>
              {categoryName}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.amountText,
            { color: isCredit ? palette.incomePositive : palette.textPrimary },
          ]}>
          {isCredit ? '+ ' : '- '}
          {formatPaise(activeTx.amountPaise)}
        </Text>
      </Animated.View>

      {/* Raw SMS Excerpt */}
      {activeTx.note ? (
        <View style={[styles.smsExcerpt, { backgroundColor: palette.bgSubtle }]}>
          <Text
            style={[styles.smsExcerptText, { color: palette.textSecondary }]}
            numberOfLines={2}>
            {activeTx.note.replace(/^\[UNMATCHED:[^\]]+\]\s*/, '')}
          </Text>
        </View>
      ) : null}

      {/* Smart Split Match Hint */}
      {smartMatch && smartMatch.kind !== 'none' && smartMatch.label && onLinkCreditSms ? (
        <Pressable
          onPress={() => onLinkCreditSms(activeTx)}
          style={({ pressed }) => [
            styles.matchHintPill,
            { backgroundColor: palette.brandSoft, borderColor: palette.brandBorder },
            pressed && styles.pressed,
          ]}>
          <Sparkles color={palette.brandPrimary} size={13} strokeWidth={2.2} />
          <Text
            style={[styles.matchHintText, { color: palette.brandPrimary }]}
            numberOfLines={1}>
            {smartMatch.label}
          </Text>
        </Pressable>
      ) : null}

      {/* Actions */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={handleDismiss}
          style={({ pressed }) => [
            styles.secondaryBtn,
            { backgroundColor: palette.bgSubtle },
            pressed && styles.pressed,
          ]}>
          <X color={palette.textSecondary} size={15} strokeWidth={2} />
          <Text style={[styles.secondaryBtnText, { color: palette.textSecondary }]}>
            Ignore
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onOpenEditModal ? onOpenEditModal(activeTx) : onOpenFullInbox?.()}
          style={({ pressed }) => [
            styles.secondaryBtn,
            { backgroundColor: palette.bgSubtle },
            pressed && styles.pressed,
          ]}>
          <Pencil color={palette.textPrimary} size={14} strokeWidth={2} />
          <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
            Edit
          </Text>
        </Pressable>

        {!isCredit && onSplitSms ? (
          <Pressable
            onPress={() => onSplitSms(activeTx)}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { backgroundColor: palette.brandSoft },
              pressed && styles.pressed,
            ]}>
            <Users color={palette.brandPrimary} size={14} strokeWidth={2} />
            <Text style={[styles.secondaryBtnText, { color: palette.brandPrimary }]}>
              Split
            </Text>
          </Pressable>
        ) : isCredit && onLinkCreditSms && openDebtors.length > 0 ? (
          <Pressable
            onPress={() => onLinkCreditSms(activeTx)}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { backgroundColor: palette.brandSoft },
              pressed && styles.pressed,
            ]}>
            <Link2 color={palette.brandPrimary} size={14} strokeWidth={2} />
            <Text style={[styles.secondaryBtnText, { color: palette.brandPrimary }]}>
              Link Split
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={handle1TapConfirm}
          disabled={confirmingId === activeTx.id}
          style={({ pressed }) => [
            styles.confirmBtn,
            { backgroundColor: palette.brandPrimary },
            pressed && styles.pressed,
          ]}>
          <Check color={palette.textInverse} size={15} strokeWidth={2.4} />
          <Text style={[styles.confirmBtnText, { color: palette.textInverse }]}>
            {confirmingId === activeTx.id ? 'Saving…' : 'Confirm'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  idleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  idleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  idleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  idleSub: {
    fontSize: 12.5,
  },
  sampleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  sampleBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  reviewCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepper: {
    flexDirection: 'row',
    gap: 4,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  accountPillText: {
    fontSize: 12,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  merchantSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  catIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catEmoji: {
    fontSize: 18,
  },
  merchantName: {
    fontSize: 15,
    fontWeight: '600',
  },
  categorySub: {
    fontSize: 12.5,
  },
  amountText: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  smsExcerpt: {
    borderRadius: 10,
    padding: 10,
  },
  smsExcerptText: {
    fontSize: 12,
    lineHeight: 17,
  },
  matchHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  matchHintText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.78,
  },
});
