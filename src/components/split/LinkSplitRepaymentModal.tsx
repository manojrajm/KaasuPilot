import { sheetIn } from '@/components/ui/Motion';
import Animated from 'react-native-reanimated';
import React, { useMemo, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CheckSquare, Sparkles, Square, X } from 'lucide-react-native';

import { splitRepo } from '@/data/repositories/splitRepo';
import { formatPaise } from '@/domain/money/format';
import {
  computeFifoAllocation,
  findBestSplitMatch,
  MatchableDebtor,
} from '@/domain/split/splitMath';
import { Transaction } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { OpenDebtorItem } from '@/hooks/useSplits';

interface LinkSplitRepaymentModalProps {
  nested?: boolean;
  visible: boolean;
  creditTxn: Transaction | null;
  accountName?: string;
  openDebtors: OpenDebtorItem[];
  onClose: () => void;
  onLinked?: (summary: { totalAppliedPaise: number; unallocatedPaise: number }) => void;
}

export function LinkSplitRepaymentModal({
  nested = false,
  visible,
  creditTxn,
  accountName,
  openDebtors,
  onClose,
  onLinked,
}: LinkSplitRepaymentModalProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();

  const matchables = useMemo<MatchableDebtor[]>(
    () =>
      openDebtors.map((item) => ({
        debtorId: item.debtor.id,
        friendName: item.debtor.friendName,
        splitTitle: item.split.title,
        remainingPaise: item.remainingPaise,
        createdAt: item.debtor.createdAt,
      })),
    [openDebtors]
  );

  const smartMatch = useMemo(() => {
    if (!creditTxn) return { kind: 'none' as const, suggestedDebtorIds: [] };
    return findBestSplitMatch(
      creditTxn.amountPaise,
      creditTxn.merchant,
      matchables
    );
  }, [creditTxn, matchables]);

  const [manualSelection, setManualSelection] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!visible || !creditTxn) return null;

  const selectedIds = manualSelection ?? smartMatch.suggestedDebtorIds;
  const selectedDebtors = matchables.filter((m) => selectedIds.includes(m.debtorId));

  const fifo = computeFifoAllocation(creditTxn.amountPaise, selectedDebtors);
  const allocMap = new Map(fifo.allocations.map((a) => [a.debtorId, a]));

  const handleToggleDebtor = (debtorId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    const base = manualSelection ?? smartMatch.suggestedDebtorIds;
    const exists = base.includes(debtorId);
    setManualSelection(
      exists ? base.filter((id) => id !== debtorId) : [...base, debtorId]
    );
    setErrorText(null);
  };

  const resetAndClose = () => {
    setManualSelection(null);
    setErrorText(null);
    onClose();
  };

  const handleConfirmLink = async () => {
    const activeAllocs = fifo.allocations
      .filter((a) => a.appliedPaise > 0)
      .map((a) => ({ debtorId: a.debtorId, appliedPaise: a.appliedPaise }));

    if (activeAllocs.length === 0) {
      setErrorText('Select at least one pending split to link.');
      return;
    }

    setSaving(true);
    setErrorText(null);
    try {
      const result = await splitRepo.linkCreditToMultipleDebtors({
        creditTxnId: creditTxn.id,
        allocations: activeAllocs,
      });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      onLinked?.({
        totalAppliedPaise: result.totalAppliedPaise,
        unallocatedPaise: result.unallocatedPaise,
      });
      resetAndClose();
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Could not link repayment.');
    } finally {
      setSaving(false);
    }
  };

  const appliedCount = fifo.allocations.filter((a) => a.appliedPaise > 0).length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={resetAndClose}>
      <View style={styles.overlay}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: nested ? "transparent" : palette.bgModalOverlay }]}
          onPress={resetAndClose}
        />

        <Animated.View entering={sheetIn}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
              paddingBottom: Math.max(insets.bottom, 18) + 8,
            },
          ]}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Link repayment to splits
              </Text>
              <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
                Incoming +{formatPaise(creditTxn.amountPaise)} from {creditTxn.merchant}
                {accountName ? ` • ${accountName}` : ''}
              </Text>
            </View>
            <Pressable
              onPress={resetAndClose}
              style={[styles.closeBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <X color={palette.textSecondary} size={18} strokeWidth={2} />
            </Pressable>
          </View>

          {/* Smart Match Banner */}
          {smartMatch.kind !== 'none' && smartMatch.label ? (
            <View style={[styles.smartBanner, { backgroundColor: palette.brandSoft }]}>
              <Sparkles color={palette.brandPrimary} size={15} strokeWidth={2} />
              <Text style={[styles.smartText, { color: palette.brandPrimary }]}>
                Match found: {smartMatch.label}
              </Text>
            </View>
          ) : null}

          {/* Pending Splits Multi-Select List */}
          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}>
            <View
              style={[
                styles.groupedList,
                {
                  backgroundColor: palette.bgSubtle,
                  borderColor: palette.borderHairline,
                },
              ]}>
              {matchables.map((m, idx) => {
                const isChecked = selectedIds.includes(m.debtorId);
                const alloc = allocMap.get(m.debtorId);
                const isLast = idx === matchables.length - 1;

                let statusHint = `Pending ${formatPaise(m.remainingPaise)}`;
                let hintColor = palette.textSecondary;
                if (isChecked && alloc) {
                  if (alloc.nextStatus === 'paid') {
                    statusHint = `Will mark Paid (${formatPaise(alloc.appliedPaise)})`;
                    hintColor = palette.incomePositive;
                  } else if (alloc.nextStatus === 'partial') {
                    statusHint = `${formatPaise(alloc.appliedPaise)} paid • ${formatPaise(alloc.remainingAfterPaise)} left`;
                    hintColor = palette.cautionAmber;
                  } else {
                    statusHint = 'SMS amount fully used above';
                    hintColor = palette.textMuted;
                  }
                }

                return (
                  <React.Fragment key={m.debtorId}>
                    <Pressable
                      onPress={() => handleToggleDebtor(m.debtorId)}
                      style={({ pressed }) => [
                        styles.row,
                        pressed && { opacity: 0.72 },
                      ]}>
                      {isChecked ? (
                        <CheckSquare color={palette.brandPrimary} size={20} strokeWidth={2.2} />
                      ) : (
                        <Square color={palette.textMuted} size={20} strokeWidth={1.8} />
                      )}

                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[styles.rowTitle, { color: palette.textPrimary }]}
                          numberOfLines={1}>
                          {m.friendName} • {m.splitTitle}
                        </Text>
                        <Text style={[styles.rowHint, { color: hintColor }]}>
                          {statusHint}
                        </Text>
                      </View>

                      <Text style={[styles.rowAmount, { color: palette.textPrimary }]}>
                        {formatPaise(m.remainingPaise)}
                      </Text>
                    </Pressable>

                    {!isLast ? (
                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: palette.borderHairline },
                        ]}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>
          </ScrollView>

          {/* Allocation Summary */}
          <View style={[styles.summaryBox, { backgroundColor: palette.bgSubtle }]}>
            <Text style={[styles.summaryLine, { color: palette.textSecondary }]}>
              Applied to splits:{' '}
              <Text style={{ color: palette.brandPrimary, fontWeight: '700' }}>
                {formatPaise(fifo.totalAppliedPaise)}
              </Text>
              {'  •  '}Fake income:{' '}
              <Text style={{ color: palette.incomePositive, fontWeight: '700' }}>₹0</Text>
            </Text>
            {fifo.unallocatedPaise > 0 ? (
              <Text style={[styles.summaryLine, { color: palette.cautionAmber }]}>
                Extra {formatPaise(fifo.unallocatedPaise)} will be saved as regular income.
              </Text>
            ) : null}
          </View>

          {errorText ? (
            <Text style={[styles.errorText, { color: palette.alertCrimson }]}>
              {errorText}
            </Text>
          ) : null}

          <Pressable
            onPress={handleConfirmLink}
            disabled={saving || appliedCount === 0}
            style={({ pressed }) => [
              styles.confirmBtn,
              {
                backgroundColor:
                  appliedCount === 0 ? palette.bgSubtle : palette.brandPrimary,
              },
              pressed && appliedCount > 0 && styles.pressed,
            ]}>
            <Check
              color={appliedCount === 0 ? palette.textMuted : '#FFFFFF'}
              size={16}
              strokeWidth={2.4}
            />
            <Text
              style={[
                styles.confirmBtnText,
                { color: appliedCount === 0 ? palette.textMuted : '#FFFFFF' },
              ]}>
              {saving
                ? 'Linking…'
                : `Settle ${appliedCount} split${appliedCount === 1 ? '' : 's'} with ${formatPaise(fifo.totalAppliedPaise)}`}
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 12,
    maxHeight: '84%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  smartText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  listScroll: {
    maxHeight: 280,
  },
  listContent: {
    paddingBottom: 2,
  },
  groupedList: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowHint: {
    fontSize: 12,
  },
  rowAmount: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  summaryBox: {
    borderRadius: 12,
    padding: 11,
    gap: 3,
  },
  summaryLine: {
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 13,
  },
  confirmBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
