import { themedStyles } from '@/hooks/useAppTheme';
import { sheetIn } from '@/components/ui/Motion';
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
import { MessageCircle, X } from 'lucide-react-native';

import {
  SplitFriendDraft,
  SplitToggleSection,
} from '@/components/split/SplitToggleSection';
import { splitRepo } from '@/data/repositories/splitRepo';
import { formatPaise } from '@/domain/money/format';
import { toPaise } from '@/domain/money/paise';
import {
  buildSplitReminderMessage,
  splitEquallyPaise,
  validateExactSplits,
} from '@/domain/split/splitMath';
import { SplitExpense, SplitMode, Transaction } from '@/domain/types';

interface SplitExistingTxnModalProps {
  nested?: boolean;
  visible: boolean;
  transaction: Transaction | null;
  accountName?: string;
  overrideTitle?: string;
  overrideCategoryId?: string;
  overrideAccountId?: string;
  onClose: () => void;
  onSplitComplete?: (split: SplitExpense) => void;
}

export function SplitExistingTxnModal({
  nested = false,
  visible,
  transaction,
  accountName,
  overrideTitle,
  overrideCategoryId,
  overrideAccountId,
  onClose,
  onSplitComplete,
}: SplitExistingTxnModalProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [friends, setFriends] = useState<SplitFriendDraft[]>([
    { id: 'f_1', name: 'Friend 1', amountInput: '' },
    { id: 'f_2', name: 'Friend 2', amountInput: '' },
  ]);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [createdSplit, setCreatedSplit] = useState<SplitExpense | null>(null);

  if (!visible || !transaction) return null;

  const totalPaidPaise = transaction.amountPaise;
  const activeTitle = overrideTitle?.trim() || transaction.merchant;

  const resetAndClose = () => {
    setErrorText(null);
    setCreatedSplit(null);
    setSplitMode('equal');
    setFriends([
      { id: 'f_1', name: 'Friend 1', amountInput: '' },
      { id: 'f_2', name: 'Friend 2', amountInput: '' },
    ]);
    onClose();
  };

  const handleConfirmSplit = async () => {
    setErrorText(null);
    let mySharePaise = 0;
    let friendsPayload: { name: string; owedPaise: number }[] = [];

    if (splitMode === 'equal') {
      const eq = splitEquallyPaise(totalPaidPaise, friends.length + 1);
      mySharePaise = eq.mySharePaise;
      friendsPayload = friends.map((f, idx) => ({
        name: f.name.trim() || `Friend ${idx + 1}`,
        owedPaise: eq.friendSharesPaise[idx],
      }));
    } else {
      const exactPaise = friends.map((f) => toPaise(f.amountInput));
      const val = validateExactSplits(totalPaidPaise, exactPaise);
      if (!val.valid) {
        setErrorText(val.reason ?? 'Please check split amounts.');
        return;
      }
      mySharePaise = val.mySharePaise;
      friendsPayload = friends.map((f, idx) => ({
        name: f.name.trim() || `Friend ${idx + 1}`,
        owedPaise: exactPaise[idx],
      }));
    }

    setSaving(true);
    try {
      const split = await splitRepo.convertTransactionToSplit({
        transactionId: transaction.id,
        accountId: overrideAccountId ?? transaction.accountId,
        categoryId: overrideCategoryId ?? transaction.categoryId,
        title: activeTitle,
        mySharePaise,
        splitMode,
        friends: friendsPayload,
      });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      onSplitComplete?.(split);
      setCreatedSplit(split);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Could not split transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleWhatsAppRemind = async (friendName: string, owedPaise: number, split: SplitExpense) => {
    const msg = buildSplitReminderMessage({
      friendName,
      title: split.title,
      totalPaidPaise: split.totalPaidPaise,
      owedPaise,
    });
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Share reminder', msg);
      }
    } catch {
      Alert.alert('Share reminder', msg);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={resetAndClose}>
      <View style={styles.overlay}>
        <Pressable style={[styles.backdrop, nested && { backgroundColor: 'transparent' }]} onPress={resetAndClose} />

        <Animated.View entering={sheetIn}
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 18) + 8 },
          ]}>
          {createdSplit ? (
            <>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>
                    Split saved! Friends owe {formatPaise(createdSplit.receivablePaise)}
                  </Text>
                  <Text style={styles.subtitle}>
                    {createdSplit.title} • Paid {formatPaise(createdSplit.totalPaidPaise)} (Your share{' '}
                    {formatPaise(createdSplit.mySharePaise)})
                  </Text>
                </View>
                <Pressable onPress={resetAndClose} style={styles.closeBtn} hitSlop={10}>
                  <X color="#8A96AD" size={18} strokeWidth={2} />
                </Pressable>
              </View>

              <View style={styles.waList}>
                {createdSplit.debtors.map((d) => (
                  <View key={d.id} style={styles.waRow}>
                    <View>
                      <Text style={styles.waName}>{d.friendName}</Text>
                      <Text style={styles.waAmount}>{formatPaise(d.owedPaise)}</Text>
                    </View>

                    <Pressable
                      onPress={() => handleWhatsAppRemind(d.friendName, d.owedPaise, createdSplit)}
                      style={styles.waBtn}>
                      <MessageCircle color="#00E676" size={14} strokeWidth={2} />
                      <Text style={styles.waBtnText}>Ask on WhatsApp</Text>
                    </Pressable>
                  </View>
                ))}
              </View>

              <Pressable onPress={resetAndClose} style={styles.doneBtn}>
                <Text style={styles.doneBtnText}>Done</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>Split transaction</Text>
                  <Text style={styles.subtitle}>
                    {activeTitle} • {formatPaise(totalPaidPaise)}
                    {accountName ? ` • ${accountName}` : ''}
                  </Text>
                </View>
                <Pressable onPress={resetAndClose} style={styles.closeBtn} hitSlop={10}>
                  <X color="#8A96AD" size={18} strokeWidth={2} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollBody}>
                <SplitToggleSection
                  enabled={true}
                  onToggleEnabled={() => {}}
                  totalPaidPaise={totalPaidPaise}
                  splitMode={splitMode}
                  onChangeSplitMode={setSplitMode}
                  friends={friends}
                  onChangeFriends={setFriends}
                />

                {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
              </ScrollView>

              <Pressable
                onPress={handleConfirmSplit}
                disabled={saving}
                style={({ pressed }) => [
                  styles.confirmBtn,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.confirmBtnText}>
                  {saving ? 'Splitting…' : `Confirm & Split ${formatPaise(totalPaidPaise)}`}
                </Text>
              </Pressable>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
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
    backgroundColor: palette.bgModalOverlay,
  },
  sheet: {
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: palette.borderHairline,
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 14,
    maxHeight: '85%',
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
    color: palette.textPrimary,
  },
  subtitle: {
    fontSize: 12.5,
    color: palette.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: 6,
    gap: 10,
  },
  errorText: {
    fontSize: 12.5,
    color: palette.alertCrimson,
    fontWeight: '600',
  },
  confirmBtn: {
    backgroundColor: palette.brandPrimary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  waList: {
    backgroundColor: palette.bgSubtle,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 10,
  },
  waRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  waName: {
    fontSize: 14,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  waAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.brandPrimary,
  },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.brandSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  waBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: palette.incomePositive,
  },
  doneBtn: {
    backgroundColor: palette.brandPrimary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  pressed: {
    opacity: 0.8,
  },
}));
