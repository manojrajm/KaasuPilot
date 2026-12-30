import { useSheetDrag } from '@/components/ui/Motion';
import Animated from 'react-native-reanimated';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CheckCircle2, Info, MessageCircle, Users, X } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { buildSplitReminderMessage } from '@/domain/split/splitMath';
import { Account, SplitDebtor, SplitExpense } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { OpenDebtorItem } from '@/hooks/useSplits';
import { formatRelativeDateTime } from '@/utils/date';

interface FriendsSplitLedgerModalProps {
  visible: boolean;
  onClose: () => void;
  openDebtors: OpenDebtorItem[];
  settledSplits: SplitExpense[];
  totalReceivablePaise: number;
  accountsById: Record<string, Account>;
  payerName?: string;
  onSettleDebtor: (debtorId: string, targetAccountId?: string) => Promise<boolean>;
}

export function FriendsSplitLedgerModal({
  visible,
  onClose,
  openDebtors,
  settledSplits,
  totalReceivablePaise,
  accountsById,
  payerName,
  onSettleDebtor,
}: FriendsSplitLedgerModalProps) {
  const drag = useSheetDrag(onClose);
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [tab, setTab] = useState<'open' | 'settled'>('open');
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const handleSendWhatsApp = async (debtor: SplitDebtor, split: SplitExpense) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const remaining = Math.max(0, debtor.owedPaise - debtor.settledPaise);
    const msg = buildSplitReminderMessage({
      friendName: debtor.friendName,
      title: split.title,
      totalPaidPaise: split.totalPaidPaise,
      owedPaise: remaining,
      payerName,
    });
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Share message', msg);
      }
    } catch {
      Alert.alert('Share message', msg);
    }
  };

  const handleSettle = async (item: OpenDebtorItem) => {
    setSettlingId(item.debtor.id);
    try {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      await onSettleDebtor(item.debtor.id, item.split.accountId);
    } finally {
      setSettlingId(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onShow={drag.prepare} onRequestClose={drag.dismiss}>
      <View style={[styles.overlay, { backgroundColor: palette.bgModalOverlay }]}>
        <Animated.View style={[
            styles.sheet,
            drag.dragStyle,
            {
              backgroundColor: palette.bgCanvas,
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}>
          {/* Header */}
          <View {...drag.panHandlers} style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
                Shared expenses
              </Text>
              <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
                Track break-time & group expenses
              </Text>
            </View>

            <Pressable
              onPress={drag.dismiss}
              style={[styles.closeBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <X color={palette.textSecondary} size={18} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Summary Banner */}
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
              ]}>
              <View style={styles.heroRow}>
                <View style={{ gap: 2 }}>
                  <Text style={[styles.heroLabel, { color: palette.textSecondary }]}>
                    Total owed to you
                  </Text>
                  <Text style={[styles.heroAmount, { color: palette.brandPrimary }]}>
                    {formatPaise(totalReceivablePaise)}
                  </Text>
                </View>

                <View style={[styles.pendingBadge, { backgroundColor: palette.brandSoft }]}>
                  <Users color={palette.brandPrimary} size={14} strokeWidth={2} />
                  <Text style={[styles.pendingBadgeText, { color: palette.brandPrimary }]}>
                    {openDebtors.length} pending
                  </Text>
                </View>
              </View>
            </View>

            {/* Segmented Tab */}
            <View style={[styles.segmentedBar, { backgroundColor: palette.bgSubtle }]}>
              <Pressable
                onPress={() => setTab('open')}
                style={[
                  styles.segBtn,
                  tab === 'open' && { backgroundColor: palette.bgSurface },
                ]}>
                <Text
                  style={[
                    styles.segText,
                    { color: tab === 'open' ? palette.textPrimary : palette.textSecondary },
                    tab === 'open' && styles.segTextActive,
                  ]}>
                  Open ({openDebtors.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTab('settled')}
                style={[
                  styles.segBtn,
                  tab === 'settled' && { backgroundColor: palette.bgSurface },
                ]}>
                <Text
                  style={[
                    styles.segText,
                    { color: tab === 'settled' ? palette.textPrimary : palette.textSecondary },
                    tab === 'settled' && styles.segTextActive,
                  ]}>
                  Settled ({settledSplits.length})
                </Text>
              </Pressable>
            </View>

            {tab === 'open' ? (
              openDebtors.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderHairline,
                    },
                  ]}>
                  <CheckCircle2 color={palette.incomePositive} size={32} strokeWidth={1.75} />
                  <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                    All settled up
                  </Text>
                  <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
                    No friends owe you money right now. Use &quot;Split with friends&quot; when adding a break or group bill.
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.groupedList,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderHairline,
                    },
                  ]}>
                  {openDebtors.map((item, idx) => {
                    const accountName =
                      accountsById[item.split.accountId]?.name ?? 'Account';
                    const isLast = idx === openDebtors.length - 1;
                    const initial = item.debtor.friendName.charAt(0).toUpperCase() || 'F';

                    return (
                      <React.Fragment key={item.debtor.id}>
                        <View style={styles.debtorRow}>
                          <View style={styles.debtorTop}>
                            <View
                              style={[
                                styles.avatarCircle,
                                { backgroundColor: palette.brandSoft },
                              ]}>
                              <Text
                                style={[
                                  styles.avatarInitial,
                                  { color: palette.brandPrimary },
                                ]}>
                                {initial}
                              </Text>
                            </View>

                            <View style={{ flex: 1, gap: 2 }}>
                              <Text
                                style={[
                                  styles.friendName,
                                  { color: palette.textPrimary },
                                ]}>
                                {item.debtor.friendName}
                              </Text>
                              <Text
                                style={[
                                  styles.splitMeta,
                                  { color: palette.textSecondary },
                                ]}
                                numberOfLines={1}>
                                {item.split.title} • {formatRelativeDateTime(item.split.createdAt)}
                              </Text>
                            </View>

                            <Text
                              style={[
                                styles.owedAmount,
                                { color: palette.brandPrimary },
                              ]}>
                              {formatPaise(item.remainingPaise)}
                            </Text>
                          </View>

                          <View style={styles.debtorActions}>
                            <Pressable
                              onPress={() => handleSendWhatsApp(item.debtor, item.split)}
                              style={({ pressed }) => [
                                styles.remindBtn,
                                { backgroundColor: palette.bgSubtle },
                                pressed && styles.pressed,
                              ]}>
                              <MessageCircle
                                color={palette.textPrimary}
                                size={14}
                                strokeWidth={2}
                              />
                              <Text
                                style={[
                                  styles.remindBtnText,
                                  { color: palette.textPrimary },
                                ]}>
                                Remind
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() => handleSettle(item)}
                              disabled={settlingId === item.debtor.id}
                              style={({ pressed }) => [
                                styles.settleBtn,
                                { backgroundColor: palette.brandPrimary },
                                pressed && styles.pressed,
                              ]}>
                              <Check color="#FFFFFF" size={14} strokeWidth={2.4} />
                              <Text style={styles.settleBtnText}>
                                {settlingId === item.debtor.id
                                  ? 'Settling…'
                                  : `Mark received (${accountName})`}
                              </Text>
                            </Pressable>
                          </View>
                        </View>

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
              )
            ) : settledSplits.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}>
                <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                  No settled history yet
                </Text>
                <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
                  Completed group splits will appear here.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.groupedList,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderHairline,
                  },
                ]}>
                {settledSplits.map((split, idx) => {
                  const isLast = idx === settledSplits.length - 1;
                  return (
                    <React.Fragment key={split.id}>
                      <View style={styles.settledRow}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[styles.friendName, { color: palette.textPrimary }]}>
                            {split.title}
                          </Text>
                          <Text style={[styles.splitMeta, { color: palette.textSecondary }]}>
                            Paid {formatPaise(split.totalPaidPaise)} • Your share{' '}
                            {formatPaise(split.mySharePaise)}
                          </Text>
                        </View>
                        <View style={[styles.settledTag, { backgroundColor: palette.incomeSoft }]}>
                          <Check color={palette.incomePositive} size={12} strokeWidth={2.5} />
                          <Text style={[styles.settledTagText, { color: palette.incomePositive }]}>
                            Settled
                          </Text>
                        </View>
                      </View>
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
            )}

            {/* Accounting Explainer */}
            <View style={[styles.infoBanner, { backgroundColor: palette.bgSubtle }]}>
              <Info color={palette.textSecondary} size={16} strokeWidth={2} />
              <Text style={[styles.infoText, { color: palette.textSecondary }]}>
                Marking a split received adds money back to your bank balance without counting it as extra monthly income.
              </Text>
            </View>
          </ScrollView>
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
  sheet: {
    flex: 1,
    paddingHorizontal: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerSub: {
    fontSize: 13,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 24,
  },
  heroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  heroAmount: {
    fontSize: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pendingBadgeText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13,
    fontWeight: '500',
  },
  segTextActive: {
    fontWeight: '600',
  },
  groupedList: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  debtorRow: {
    padding: 14,
    gap: 12,
  },
  debtorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontWeight: '700',
  },
  friendName: {
    fontSize: 15,
    fontWeight: '600',
  },
  splitMeta: {
    fontSize: 12.5,
  },
  owedAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  debtorActions: {
    flexDirection: 'row',
    gap: 8,
  },
  remindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  remindBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  settleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  settleBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  settledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 12,
  },
  settledTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  settledTagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    padding: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.78,
  },
});
