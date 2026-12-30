import { themedStyles } from '@/hooks/useAppTheme';
import { useSheetDrag } from '@/components/ui/Motion';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import React, { useEffect, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { LinkSplitRepaymentModal } from '@/components/split/LinkSplitRepaymentModal';
import { SplitExistingTxnModal } from '@/components/split/SplitExistingTxnModal';
import { useCategories } from '@/hooks/useCategories';
import { OpenDebtorItem } from '@/hooks/useSplits';
import { formatPaise } from '@/domain/money/format';
import { extractUnmatchedBankInfo } from '@/domain/sms/types';
import { Account, Transaction } from '@/domain/types';
import { smsBackgroundReceiver } from '@/services/smsBackgroundReceiver';
import { smsIngestionService } from '@/services/smsIngestion';
import { smsInboxScanner } from '@/services/smsInboxScanner';

interface SmsReviewModalProps {
  visible: boolean;
  onClose: () => void;
  pendingTransactions: Transaction[];
  accounts: Account[];
  accountsById: Record<string, Account>;
  openDebtors?: OpenDebtorItem[];
  onApprove: (id: string, updates?: { categoryId?: string; merchant?: string; accountId?: string }) => Promise<void>;
  onDismiss: (id: string) => Promise<void>;
}

interface CardEditState {
  merchant?: string;
  categoryId?: string;
  accountId?: string;
  showAccountPicker?: boolean;
}

export function SmsReviewModal({
  visible,
  onClose,
  pendingTransactions,
  accounts,
  accountsById,
  openDebtors = [],
  onApprove,
  onDismiss,
}: SmsReviewModalProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { expenseCategories, incomeCategories } = useCategories();
  const [cardEdits, setCardEdits] = useState<Record<string, CardEditState>>({});
  const [showSimulateOptions, setShowSimulateOptions] = useState(false);
  const [hasSmsPermission, setHasSmsPermission] = useState<boolean>(false);
  const [scanning, setScanning] = useState(false);
  const [splitTarget, setSplitTarget] = useState<{
    tx: Transaction;
    merchant?: string;
    categoryId?: string;
    accountId?: string;
  } | null>(null);
  const [linkTarget, setLinkTarget] = useState<Transaction | null>(null);

  useEffect(() => {
    if (visible && Platform.OS === 'android') {
      smsBackgroundReceiver.hasSmsPermissions().then(setHasSmsPermission);
    }
  }, [visible]);

  const handleToggleSmsPermission = async () => {
    const res = await smsBackgroundReceiver.requestSmsPermissions();
    setHasSmsPermission(res.granted);
    if (res.granted) {
      Alert.alert(
        'APK Auto-Capture Active',
        'KasuPilot will now automatically intercept and parse bank transaction SMS in the background!'
      );
    } else {
      Alert.alert(
        'Permission Required',
        'Android SMS permissions (RECEIVE_SMS) are needed for automatic background capture. In Expo Go or web, use the Simulate Bank SMS tool below.'
      );
    }
  };

  /** Re-reads the last 20 inbox SMS and adds any bank transaction KasuPilot missed. */
  const handleScanInbox = async () => {
    if (scanning) return;
    setScanning(true);
    try {
      const r = await smsInboxScanner.scanRecent();
      if (r.status === 'no_permission') {
        Alert.alert(
          'SMS permission needed',
          'Allow SMS access for KasuPilot to scan your inbox. On Android 13+, first open Settings → Apps → KasuPilot → ⋮ → Allow restricted settings.'
        );
      } else if (r.status === 'unavailable') {
        Alert.alert('Not available in this build', 'Inbox scanning needs the latest KasuPilot APK.');
      } else if (r.status === 'error') {
        Alert.alert('Scan failed', r.error ?? 'Could not read the SMS inbox.');
      } else if (r.status === 'ok') {
        Alert.alert(
          r.added > 0 ? `${r.added} new transaction${r.added === 1 ? '' : 's'} found` : 'Nothing missed',
          `Scanned ${r.scanned} recent SMS.\n• Added for review: ${r.added}\n• Already in KasuPilot: ${r.duplicates}\n• Not bank transactions: ${r.notFinancial}`
        );
      }
    } finally {
      setScanning(false);
    }
  };

  const updateCard = (txId: string, updates: Partial<CardEditState>) => {
    setCardEdits((prev) => ({
      ...prev,
      [txId]: { ...prev[txId], ...updates },
    }));
  };

  const handleSimulate = async (sampleIndex: number) => {
    const samples = smsIngestionService.getSampleSms(accounts);
    const sample = samples[sampleIndex];
    if (!sample) return;

    const res = await smsIngestionService.ingestSms(sample);
    if (res.isDuplicate) {
      Alert.alert('Duplicate Detected', 'This SMS has already been parsed and added to the ledger.');
    } else if (res.accepted) {
      setShowSimulateOptions(false);
    }
  };

  const handleConfirmApprove = async (tx: Transaction) => {
    const edit = cardEdits[tx.id] || {};
    const finalMerchant = (edit.merchant !== undefined ? edit.merchant : tx.merchant).trim() || tx.merchant;
    const finalCategoryId = edit.categoryId || tx.categoryId;
    const finalAccountId = edit.accountId || tx.accountId;

    await onApprove(tx.id, {
      merchant: finalMerchant,
      categoryId: finalCategoryId,
      accountId: finalAccountId,
    });
  };

  const cardAccount = accounts.find((a) => a.type === 'card' || a.lastFourDigits);
  const sampleCardLabel = cardAccount?.name || 'Saved Card';

  const drag = useSheetDrag(onClose);
  const nested = !!(splitTarget || linkTarget);
  const depth = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(nested ? 0.96 : 1, { duration: 160 }) }],
  }));

  return (
    <Modal visible={visible} animationType="none" transparent onShow={drag.prepare} onRequestClose={drag.dismiss}>
      <View style={styles.overlay}>
        <Pressable style={styles.dismissBackdrop} onPress={drag.dismiss} />
        <Animated.View style={[styles.sheet, nested ? depth : drag.dragStyle]}>
          {/* Top Drag Handle Indicator */}
          <View {...drag.panHandlers} style={styles.dragHandleContainer}>
            <View style={styles.dragHandleBar} />
          </View>

          {/* Header */}
          <View {...drag.panHandlers} style={styles.header}>
            <View style={[styles.headerLeft, { flexShrink: 1 }]}>
              <View style={styles.smsBadge}>
                <Text style={styles.smsBadgeIcon}>📬</Text>
                <Text style={styles.smsBadgeText}>Bank SMS</Text>
              </View>
              <Text style={styles.title}>
                Review Inbox ({pendingTransactions.length})
              </Text>
            </View>

            <Pressable onPress={drag.dismiss} style={styles.closeBtn} hitSlop={10}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(96, insets.bottom + 48) },
            ]}>
            {/* Simulation & Background Ingestion Toolbar */}
            <View style={styles.simulateBar}>
              <View style={styles.simulateBarLeft}>
                <Text style={[styles.simulateDot, hasSmsPermission && { color: '#00E676' }]}>●</Text>
                <Text style={styles.simulateLabel}>
                  {hasSmsPermission
                    ? 'APK Auto-Capture Active'
                    : '100% On-Device Regex'}
                </Text>
              </View>
              <View style={styles.simulateBarRight}>
                {Platform.OS === 'android' && !hasSmsPermission ? (
                  <Pressable onPress={handleToggleSmsPermission} style={styles.permBtn}>
                    <Text style={styles.permBtnText}>Enable Auto-SMS</Text>
                  </Pressable>
                ) : null}
                {Platform.OS === 'android' && smsInboxScanner.isAvailable() ? (
                  <Pressable
                    onPress={handleScanInbox}
                    disabled={scanning}
                    accessibilityRole="button"
                    accessibilityLabel="Scan the last 20 SMS for missed transactions"
                    style={[styles.permBtn, scanning && { opacity: 0.5 }]}>
                    <Text style={styles.permBtnText}>{scanning ? 'Scanning…' : '🔄 Scan inbox'}</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setShowSimulateOptions((prev) => !prev)}
                  style={styles.simulateBtn}>
                  <Text style={styles.simulateBtnText}>
                    {showSimulateOptions ? 'Hide ▲' : '＋ Simulate ▼'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {showSimulateOptions ? (
              <View style={styles.simulatePillsRow}>
                <Pressable onPress={() => handleSimulate(0)} style={styles.simChip}>
                  <Text style={styles.simChipText}>🍔 Swiggy ₹349 ({sampleCardLabel})</Text>
                </Pressable>
                <Pressable onPress={() => handleSimulate(1)} style={styles.simChip}>
                  <Text style={styles.simChipText}>⛽ Shell Fuel ₹2,000 ({sampleCardLabel})</Text>
                </Pressable>
                <Pressable onPress={() => handleSimulate(2)} style={[styles.simChip, styles.simChipWarning]}>
                  <Text style={[styles.simChipText, styles.simChipWarningText]}>
                    ⚠️ Blinkit ₹640 (Unmatched HDFC ••4410)
                  </Text>
                </Pressable>
                <Pressable onPress={() => handleSimulate(3)} style={styles.simChip}>
                  <Text style={styles.simChipText}>💰 Salary ₹62,000 ({sampleCardLabel})</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Empty State */}
            {pendingTransactions.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>✨</Text>
                <Text style={styles.emptyTitle}>All Caught Up!</Text>
                <Text style={styles.emptySub}>
                  No bank SMS pending review. Incoming bank SMS will appear here with instant account and category editing.
                </Text>
              </View>
            ) : null}

            {/* Pending Items */}
            {pendingTransactions.map((tx) => {
              const edit = cardEdits[tx.id] || {};
              const isCredit = tx.direction === 'credit';
              const categories = isCredit ? incomeCategories : expenseCategories;

              const activeAccountId = edit.accountId ?? tx.accountId;
              const activeCategoryId = edit.categoryId ?? tx.categoryId;
              const activeMerchant = edit.merchant !== undefined ? edit.merchant : tx.merchant;
              const account = accountsById[activeAccountId];

              const unmatched = extractUnmatchedBankInfo(tx.note);
              const isAccountPickerOpen = edit.showAccountPicker ?? Boolean(unmatched);

              return (
                <View key={tx.id} style={styles.txCard}>
                  {/* Unmatched Bank Alert Banner */}
                  {unmatched ? (
                    <View style={styles.unmatchedAlertBanner}>
                      <View style={styles.unmatchedRow}>
                        <Text style={styles.unmatchedIcon}>⚠️</Text>
                        <Text style={styles.unmatchedTitle}>
                          Unmatched account {unmatched.detectedBankCode} ••{unmatched.detectedLastFour}
                        </Text>
                      </View>
                      <Text style={styles.unmatchedSubtitle}>
                        This bank card is not yet registered. Tap an account below to select which card to charge:
                      </Text>
                    </View>
                  ) : null}

                  {/* Top Row: Account Pill & Amount */}
                  <View style={styles.cardTopRow}>
                    <Pressable
                      onPress={() => updateCard(tx.id, { showAccountPicker: !isAccountPickerOpen })}
                      style={styles.accountBadge}>
                      <Text style={styles.accountBadgeText}>
                        {account?.type === 'cash' ? '💵' : '🏦'} {account?.name ?? 'Account'}{' '}
                        {account?.lastFourDigits ? `•• ${account.lastFourDigits}` : ''}
                      </Text>
                      <Text style={styles.dropdownCaret}>▾</Text>
                    </Pressable>

                    <Text
                      style={[
                        styles.cardAmount,
                        isCredit ? styles.amountCredit : styles.amountDebit,
                      ]}>
                      {isCredit ? '+ ' : '- '}
                      {formatPaise(tx.amountPaise)}
                    </Text>
                  </View>

                  {/* Interactive Account Selector Chips */}
                  {isAccountPickerOpen ? (
                    <View style={styles.accountSelectorSection}>
                      <Text style={styles.sectionSmallLabel}>Choose an account</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.selectorScroll}>
                        {accounts.map((acc) => {
                          const isSel = acc.id === activeAccountId;
                          return (
                            <Pressable
                              key={acc.id}
                              onPress={() =>
                                updateCard(tx.id, {
                                  accountId: acc.id,
                                  showAccountPicker: false,
                                })
                              }
                              style={[
                                styles.accountOptionChip,
                                isSel && styles.accountOptionChipActive,
                              ]}>
                              <Text style={styles.accountOptionIcon}>
                                {acc.type === 'cash' ? '💵' : '🏦'}
                              </Text>
                              <Text
                                style={[
                                  styles.accountOptionText,
                                  isSel && styles.accountOptionTextActive,
                                ]}>
                                {acc.name} {acc.lastFourDigits ? `••${acc.lastFourDigits}` : ''}
                              </Text>
                              {isSel ? <Text style={styles.checkIcon}>✓</Text> : null}
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  ) : null}

                  {/* Merchant Editable Input */}
                  <View style={styles.merchantEditRow}>
                    <Text style={styles.fieldLabel}>Merchant:</Text>
                    <TextInput
                      value={activeMerchant}
                      onChangeText={(text) => updateCard(tx.id, { merchant: text })}
                      style={styles.merchantInput}
                      placeholder="Merchant Name"
                      placeholderTextColor="#5A667D"
                    />
                  </View>

                  {/* Interactive Category Selector (Direct Chips) */}
                  <View style={styles.categoryPickerSection}>
                    <View style={styles.categoryHeader}>
                      <Text style={styles.fieldLabel}>Category Classification:</Text>
                      <Text style={styles.activeCategoryPill}>
                        {categories.find((c) => c.id === activeCategoryId)?.emoji}{' '}
                        {categories.find((c) => c.id === activeCategoryId)?.name ?? 'Category'}
                      </Text>
                    </View>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.categoryScroll}>
                      {categories.map((c) => {
                        const isSel = activeCategoryId === c.id;
                        return (
                          <Pressable
                            key={c.id}
                            onPress={() => updateCard(tx.id, { categoryId: c.id })}
                            style={[styles.catChip, isSel && styles.catChipActive]}>
                            <Text style={styles.catEmoji}>{c.emoji}</Text>
                            <Text style={[styles.catName, isSel && styles.catNameActive]}>
                              {c.name}
                            </Text>
                            {isSel ? <Text style={styles.checkIcon}>✓</Text> : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>

                  {/* SMS Raw Snippet */}
                  <View style={styles.smsSnippetBox}>
                    <Text style={styles.smsSnippetText} numberOfLines={2}>
                      💬 {tx.note?.replace(/\[UNMATCHED:[^\]]+\]\s*/, '') || 'Bank SMS message'}
                    </Text>
                    <Text style={styles.dateText}>
                      {new Date(tx.txnDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>

                  {/* Action Buttons: Dismiss, Split (Expenses) / Link Split (Credits), Approve */}
                  <View style={styles.actionsRow}>
                    <Pressable
                      onPress={() => onDismiss(tx.id)}
                      style={({ pressed }) => [styles.dismissBtn, pressed && styles.btnPressed]}>
                      <Text style={styles.dismissBtnText}>✕ Dismiss</Text>
                    </Pressable>

                    {!isCredit ? (
                      <Pressable
                        onPress={() =>
                          setSplitTarget({
                            tx,
                            merchant: activeMerchant,
                            categoryId: activeCategoryId,
                            accountId: activeAccountId,
                          })
                        }
                        style={({ pressed }) => [styles.splitBtn, pressed && styles.btnPressed]}>
                        <Text style={styles.splitBtnText}>Split bill</Text>
                      </Pressable>
                    ) : openDebtors.length > 0 ? (
                      <Pressable
                        onPress={() => setLinkTarget(tx)}
                        style={({ pressed }) => [styles.splitBtn, pressed && styles.btnPressed]}>
                        <Text style={styles.splitBtnText}>Link Split</Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => handleConfirmApprove(tx)}
                      style={({ pressed }) => [styles.approveBtn, pressed && styles.btnPressed]}>
                      <Text style={styles.approveBtnText}>✓ Approve</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Animated.View>
      </View>

      <SplitExistingTxnModal
        nested
        visible={splitTarget !== null}
        transaction={splitTarget?.tx ?? null}
        accountName={
          splitTarget
            ? accountsById[splitTarget.accountId ?? splitTarget.tx.accountId]?.name
            : undefined
        }
        overrideTitle={splitTarget?.merchant}
        overrideCategoryId={splitTarget?.categoryId}
        overrideAccountId={splitTarget?.accountId}
        onClose={() => setSplitTarget(null)}
      />

      <LinkSplitRepaymentModal
        nested
        visible={linkTarget !== null}
        creditTxn={linkTarget}
        accountName={linkTarget ? accountsById[linkTarget.accountId]?.name : undefined}
        openDebtors={openDebtors}
        onClose={() => setLinkTarget(null)}
      />
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    justifyContent: 'flex-end',
  },
  dismissBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 560,
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: palette.brandBorder,
    height: '86%',
    maxHeight: '92%',
    flexDirection: 'column',
    overflow: 'hidden',
    paddingTop: Spacing.two,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  dragHandleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.bgSubtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
  },
  headerLeft: {
    gap: 4,
  },
  smsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.brandSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  smsBadgeIcon: {
    fontSize: 10,
  },
  smsBadgeText: {
    color: palette.brandPrimary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    color: palette.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: palette.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: 90,
    gap: Spacing.four,
  },
  simulateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.brandSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  simulateBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  simulateDot: {
    color: palette.incomePositive,
    fontSize: 10,
  },
  simulateLabel: {
    color: palette.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  simulateBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  permBtn: {
    backgroundColor: palette.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  permBtnText: {
    color: palette.incomePositive,
    fontSize: 10.5,
    fontWeight: '800',
  },
  simulateBtn: {
    backgroundColor: palette.brandSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  simulateBtnText: {
    color: palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  simulatePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    borderRadius: 14,
    padding: 10,
  },
  simChip: {
    backgroundColor: palette.bgSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  simChipText: {
    color: palette.textPrimary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  simChipWarning: {
    backgroundColor: palette.brandSoft,
    borderColor: palette.brandPrimary,
  },
  simChipWarningText: {
    color: palette.brandPrimary,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 36,
  },
  emptyTitle: {
    color: palette.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  emptySub: {
    color: palette.textMuted,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
  txCard: {
    backgroundColor: palette.bgSubtle,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    padding: 14,
    gap: 12,
  },
  unmatchedAlertBanner: {
    backgroundColor: palette.alertSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  unmatchedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unmatchedIcon: {
    fontSize: 14,
  },
  unmatchedTitle: {
    color: palette.alertCrimson,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  unmatchedSubtitle: {
    color: palette.alertCrimson,
    fontSize: 11,
    lineHeight: 15,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.bgSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  accountBadgeText: {
    color: palette.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  dropdownCaret: {
    color: palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  cardAmount: {
    fontSize: 18,
    fontWeight: '900',
  },
  amountDebit: {
    color: palette.textPrimary,
  },
  amountCredit: {
    color: palette.incomePositive,
  },
  accountSelectorSection: {
    backgroundColor: palette.bgModalOverlay,
    borderRadius: 12,
    padding: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  sectionSmallLabel: {
    color: palette.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  selectorScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  accountOptionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.bgSubtle,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  accountOptionChipActive: {
    backgroundColor: palette.brandSoft,
    borderColor: palette.brandPrimary,
  },
  accountOptionIcon: {
    fontSize: 12,
  },
  accountOptionText: {
    color: palette.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  accountOptionTextActive: {
    color: palette.brandPrimary,
    fontWeight: '800',
  },
  checkIcon: {
    color: palette.brandPrimary,
    fontSize: 11,
    fontWeight: '900',
  },
  merchantEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldLabel: {
    color: palette.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  merchantInput: {
    flex: 1,
    backgroundColor: palette.bgCanvas,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    color: palette.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  categoryPickerSection: {
    gap: 6,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeCategoryPill: {
    color: palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.bgSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  catChipActive: {
    backgroundColor: palette.brandSoft,
    borderColor: palette.brandPrimary,
  },
  catEmoji: {
    fontSize: 13,
  },
  catName: {
    color: palette.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  catNameActive: {
    color: palette.brandPrimary,
    fontWeight: '800',
  },
  smsSnippetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.bgModalOverlay,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  smsSnippetText: {
    color: palette.textMuted,
    fontSize: 11,
    flex: 1,
  },
  dateText: {
    color: palette.textMuted,
    fontSize: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  dismissBtn: {
    flex: 1,
    backgroundColor: palette.alertSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtnText: {
    color: palette.alertCrimson,
    fontSize: 12.5,
    fontWeight: '800',
  },
  splitBtn: {
    flex: 1.2,
    backgroundColor: palette.brandSoft,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  splitBtnText: {
    color: palette.brandPrimary,
    fontSize: 12.5,
    fontWeight: '800',
  },
  approveBtn: {
    flex: 2,
    backgroundColor: palette.brandPrimary,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: palette.shadowColor,
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  approveBtnText: {
    color: palette.textInverse,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  btnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
}));
