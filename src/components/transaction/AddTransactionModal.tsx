import { useReveal } from '@/components/ui/Presentation';
import { themedStyles, useAppTheme } from '@/hooks/useAppTheme';
import { MotionButton } from '@/components/ui/Motion';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState, useEffect } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { profileRepo } from '@/data/repositories/profileRepo';
import { splitRepo } from '@/data/repositories/splitRepo';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { CategoryEditorModal } from '@/components/category/CategoryEditorModal';
import { Category3DIcon } from '@/components/ui/Category3DIcon';
import { Plus } from 'lucide-react-native';
import { TransactionFeedbackModal } from '@/components/transaction/TransactionFeedbackModal';
import {
  SplitFriendDraft,
  SplitToggleSection,
} from '@/components/split/SplitToggleSection';
import { formatPaise } from '@/domain/money/format';
import { parseEntryPaise, toPaise } from '@/domain/money/paise';
import {
  buildSplitReminderMessage,
  splitEquallyPaise,
  validateExactSplits,
} from '@/domain/split/splitMath';
import { SplitExpense, SplitMode, TransactionDirection } from '@/domain/types';

interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: {
    merchant: string;
    amountPaise: number;
    direction: TransactionDirection;
    categoryId: string;
    accountId: string;
    note?: string;
    taxTag?: '80C' | '80D' | 'HRA' | null;
  }) => Promise<void>;
}

export function AddTransactionModal({
  visible,
  onClose,
  onSave,
}: AddTransactionModalProps) {
  const styles = useStyles();
  const { palette } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { accounts } = useAccounts();
  const { expenseCategories, incomeCategories, createCategory } = useCategories();
  const [direction, setDirection] = useState<TransactionDirection>('debit');
  const [amountInput, setAmountInput] = useState('');
  const amountField = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const latestAmount = React.useRef('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);
  const amountLight = useAnimatedStyle(() => ({ opacity: 0.09 + pulse.value * 0.12 }));
  const updateAmount = (text: string) => {
    if (text && !reduced) {
      pulse.set(withSequence(withTiming(1, { duration: 75 }), withTiming(0, { duration: 205 })));
    }
    latestAmount.current = text;
    setAmountInput(text);
    setAmountError(null);
  };
  const [merchant, setMerchant] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('cat_food');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [note, setNote] = useState('');
  const [taxTag, setTaxTag] = useState<'80C' | '80D' | 'HRA' | null>(null);
  const amountTop = React.useRef(0);
  const formScroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [showCustomCatEditor, setShowCustomCatEditor] = useState(false);
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [splitFriends, setSplitFriends] = useState<SplitFriendDraft[]>([
    { id: 'f_1', name: 'Friend 1', amountInput: '' },
    { id: 'f_2', name: 'Friend 2', amountInput: '' },
  ]);
  const [postSplitPrompt, setPostSplitPrompt] = useState<SplitExpense | null>(null);
  const [feedbackData, setFeedbackData] = useState<{
    visible: boolean;
    direction: TransactionDirection;
    amountPaise: number;
    merchant: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedAccountId && accounts.length > 0) {
      profileRepo.getProfile().then((p) => {
        setSelectedAccountId(p.salaryAccountId ?? accounts[0]?.id ?? 'acc_cash');
      }).catch(() => {
        setSelectedAccountId(accounts[0]?.id ?? 'acc_cash');
      });
    }
  }, [accounts, selectedAccountId]);

  // Active categories based on dual Income vs Expense mode
  const isIncome = direction === 'credit';
  const accent = isIncome ? '#34D399' : '#FB7185';
  const activeCategories = isIncome ? incomeCategories : expenseCategories;

  // Auto-switch category when direction changes if the current selection belongs to the other mode
  const handleToggleDirection = (newDir: TransactionDirection) => {
    if (newDir === direction) return;
    setDirection(newDir);
    if (newDir === 'credit') {
      setSplitEnabled(false);
    }
    const targetCategories = newDir === 'credit' ? incomeCategories : expenseCategories;
    const match = targetCategories.find((c) => c.id === selectedCategoryId);
    if (!match && targetCategories.length > 0) {
      setSelectedCategoryId(targetCategories[0].id);
    }
  };

  const resetForm = () => {
    updateAmount('');
    setMerchant('');
    setNote('');
    setTaxTag(null);
    setAmountError(null);
    setSplitEnabled(false);
    setSplitMode('equal');
    setSplitFriends([
      { id: 'f_1', name: 'Friend 1', amountInput: '' },
      { id: 'f_2', name: 'Friend 2', amountInput: '' },
    ]);
  };

  const [saving, setSaving] = useState(false);
  const showEntry = visible && !feedbackData && !postSplitPrompt;
  const reveal = useReveal(showEntry, onClose, 'entry');

  // Android resizes the modal itself. Its bottom inset may include the entire IME.
  // Never add that height to the save bar a second time.
  useEffect(() => {
    if (!showEntry) return;
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardOpen(true);
      if (amountField.current?.isFocused()) {
        formScroll.current?.scrollTo({ y: amountTop.current, animated: false });
      }
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, [showEntry]);

  useEffect(() => {
    if (amountError) formScroll.current?.scrollTo({ y: amountTop.current, animated: false });
  }, [amountError]);

  const enteredPaise = parseEntryPaise(amountInput) ?? 0;
  const actionLabel = saving ? 'Saving...'
    : splitEnabled && !isIncome ? 'Save and split'
    : enteredPaise > 0 ? 'Save ' + formatPaise(enteredPaise, { showPaise: true })
    : isIncome ? 'Save income' : 'Save expense';

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveEntry();
    } catch {
      setAmountError('Could not save. Check the entry and try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveEntry = async () => {
    const paise = parseEntryPaise(latestAmount.current);
    if (paise === null) {
      setAmountError('Enter an amount with up to two decimal places.');
      return;
    }
    if (paise <= 0) {
      setAmountError('⚠️ Please enter a valid amount greater than ₹0');
      return;
    }
    const finalMerchant =
      merchant.trim() || (isIncome ? 'Income Deposit' : 'General Expense');

    if (splitEnabled && !isIncome) {
      let mySharePaise = 0;
      let friendsPayload: { name: string; owedPaise: number }[] = [];

      if (splitMode === 'equal') {
        const eq = splitEquallyPaise(paise, splitFriends.length + 1);
        mySharePaise = eq.mySharePaise;
        friendsPayload = splitFriends.map((f, idx) => ({
          name: f.name.trim() || `Friend ${idx + 1}`,
          owedPaise: eq.friendSharesPaise[idx],
        }));
      } else {
        const exactPaise = splitFriends.map((f) => toPaise(f.amountInput));
        const val = validateExactSplits(paise, exactPaise);
        if (!val.valid) {
          setAmountError(val.reason ?? 'Please check split amounts.');
          return;
        }
        mySharePaise = val.mySharePaise;
        friendsPayload = splitFriends.map((f, idx) => ({
          name: f.name.trim() || `Friend ${idx + 1}`,
          owedPaise: exactPaise[idx],
        }));
      }

      try {
        const createdSplit = await splitRepo.createSplitExpense({
          accountId: selectedAccountId,
          categoryId: selectedCategoryId,
          title: finalMerchant,
          note: note.trim() || undefined,
          totalPaidPaise: paise,
          mySharePaise,
          splitMode,
          taxTag,
          friends: friendsPayload,
        });
        resetForm();
        setPostSplitPrompt(createdSplit);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save split expense.';
        setAmountError(msg);
      }
      return;
    }

    await onSave({
      merchant: finalMerchant,
      amountPaise: paise,
      direction,
      categoryId: selectedCategoryId,
      accountId: selectedAccountId,
      note: note.trim() || undefined,
      taxTag,
    });

    const savedDirection = direction;
    resetForm();

    // Trigger celebratory or sympathetic animated feedback
    setFeedbackData({
      visible: true,
      direction: savedDirection,
      amountPaise: paise,
      merchant: finalMerchant,
    });
  };

  const handleFeedbackClose = () => {
    setFeedbackData(null);
    onClose();
  };

  return (
    <>
      <Modal
        visible={showEntry}
        onShow={() => setKeyboardOpen(Keyboard.isVisible())}
        animationType="none"
        transparent
        onRequestClose={() => { if (!saving) reveal.dismiss(); }}>
      <Animated.View style={[styles.modalOverlay, reveal.backdrop]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View
            pointerEvents={saving ? 'none' : 'auto'}
            style={[styles.sheetContainer, keyboardOpen && styles.typingSheet, reveal.surface]}>
            <Animated.View pointerEvents="none" key={direction}
              entering={reduced ? undefined : FadeIn.duration(340)}
              exiting={reduced ? undefined : FadeOut.duration(310)}
              style={StyleSheet.absoluteFill}>
              <LinearGradient colors={[accent + '29', accent + '00']}
                start={{ x: 1, y: 0 }} end={{ x: 0.5, y: 0.45 }} style={StyleSheet.absoluteFill} />
            </Animated.View>
            <Animated.View style={[{ flex: 1 }, reveal.content]}>
            <View style={styles.handle} />
            <View style={styles.sheetTopRow}>
              <MotionButton accessibilityLabel="Close" onPress={reveal.dismiss} style={styles.closeBtn} hitSlop={8}>
                <Animated.View style={reveal.cross}>
                  <Plus color={palette.textPrimary} size={20} style={{ transform: [{ rotate: '45deg' }] }} />
                </Animated.View>
              </MotionButton>

              <View style={styles.headerTitleContainer}>
                <Text
                  style={[
                    styles.sheetTitle,
                    isIncome && styles.sheetTitleIncome,
                  ]}>
                  {isIncome ? 'New income' : 'New expense'}
                </Text>
              </View>

              <Pressable onPress={resetForm} style={styles.resetBtn} hitSlop={12}>
                <Text style={styles.resetBtnText}>Clear</Text>
              </Pressable>
            </View>

            <ScrollView
              ref={formScroll}
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
              bounces={true}>
              {/* Keep the mode switch in the scrollable region on short screens. */}
              <View style={styles.directionToggleContainer}>
                <Pressable
                  onPress={() => handleToggleDirection('debit')}
                  style={[
                    styles.directionBtn,
                    !isIncome && styles.directionBtnActiveDebit,
                  ]}>
                  <Text
                    style={[
                      styles.directionBtnText,
                      !isIncome && styles.directionBtnTextActive,
                    ]}>
                    Expense
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleToggleDirection('credit')}
                  style={[
                    styles.directionBtn,
                    isIncome && styles.directionBtnActiveCredit,
                  ]}>
                  <Text
                    style={[
                      styles.directionBtnText,
                      isIncome && styles.directionBtnTextActive,
                    ]}>
                    Income
                  </Text>
                </Pressable>
              </View>

              <View
                onLayout={event => { amountTop.current = Math.max(0, event.nativeEvent.layout.y - 8); }}
                style={[
                  styles.amountHeroCard,
                  keyboardOpen && { paddingVertical: 10 },
                  isIncome && styles.amountHeroCardIncome,
                  !!amountError && { borderColor: palette.alertCrimson },
                ]}>


                <Animated.View pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { backgroundColor: accent }, amountLight]} />
                <View style={styles.amountTopMetaRow}>
                  <Text style={styles.amountLabel}>Amount in INR</Text>
                </View>

                <View style={styles.amountInputRow}>
                  <Text
                    style={[
                      styles.rupeePrefix,
                      isIncome ? styles.rupeePrefixIncome : styles.rupeePrefixExpense,
                    ]}>
                    {isIncome ? '+ ₹' : '₹'}
                  </Text>
                  <TextInput
                    ref={amountField}
                    accessibilityLabel={isIncome ? 'Income amount in rupees' : 'Expense amount in rupees'}
                    value={amountInput}
                    onChangeText={updateAmount}
                    onFocus={() => formScroll.current?.scrollTo({ y: amountTop.current, animated: false })}
                    inputMode="decimal"
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                    selectTextOnFocus={false}
                    multiline={false}
                    placeholder="0.00"
                    placeholderTextColor={palette.textMuted}
                    keyboardType="decimal-pad"
                    style={[styles.amountTextInput, amountInput.length > 9 && { fontSize: 25 }]}
                    autoFocus={false}
                  />
                </View>

                {amountError ? (
                  <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>{amountError}</Text>
                  </View>
                ) : null}
              </View>

              {/* Merchant / Payee Input */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionHeaderLabel}>
                  {isIncome ? 'Received from' : 'Paid to'}
                </Text>
                <TextInput
                  value={merchant}
                  onChangeText={setMerchant}
                  placeholder={
                    isIncome
                      ? 'Employer or person'
                      : 'Shop or person'
                  }
                  placeholderTextColor={palette.textMuted}
                  style={styles.standardTextInput}
                />
              </View>

              {/* DUAL 3D CATEGORIES CAROUSEL */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeaderLabel}>
                    {isIncome
                      ? 'Income source'
                      : 'Expense category'}
                  </Text>
                  <Text style={styles.sectionSubCount}>
                    {activeCategories.length} items
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  nestedScrollEnabled={true}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryScroll}>
                  {activeCategories.map((cat) => {
                    const isSelected = selectedCategoryId === cat.id;

                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setSelectedCategoryId(cat.id)}
                        style={[
                          styles.categoryItem,
                          isSelected &&
                            (isIncome
                              ? styles.categoryItemSelectedIncome
                              : styles.categoryItemSelected),
                        ]}>
                        <Category3DIcon
                          emoji={cat.emoji}
                          color={cat.color}
                          gradientColors={cat.gradientColors}
                          size={48}
                          selected={isSelected}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.categoryName,
                            isSelected &&
                              (isIncome
                                ? styles.categoryNameSelectedIncome
                                : styles.categoryNameSelected),
                          ]}>
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}

                  {/* Quick Add Custom Category */}
                  <Pressable
                    onPress={() => setShowCustomCatEditor(true)}
                    style={[styles.categoryItem, styles.categoryItemCustom]}>
                    <View style={styles.categoryCustomIconCircle}>
                      <Text style={styles.categoryCustomPlus}>+</Text>
                    </View>
                    <Text numberOfLines={1} style={styles.categoryName}>
                      + Custom
                    </Text>
                  </Pressable>
                </ScrollView>
              </View>

              {/* Account Selector */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionHeaderLabel}>
                  {isIncome ? 'Deposit into' : 'Pay from'}
                </Text>
                <View style={styles.accountChipsRow}>
                  {accounts.map((acc) => {
                    const isSelected = selectedAccountId === acc.id;

                    return (
                      <Pressable
                        key={acc.id}
                        onPress={() => setSelectedAccountId(acc.id)}
                        style={[
                          styles.accountChip,
                          isSelected &&
                            (isIncome
                              ? styles.accountChipSelectedIncome
                              : styles.accountChipSelected),
                        ]}>
                        <Text
                          style={[
                            styles.accountChipText,
                            isSelected &&
                              (isIncome
                                ? styles.accountChipTextSelectedIncome
                                : styles.accountChipTextSelected),
                          ]}>
                          {acc.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Break-Time Split With Friends (Expenses Only) */}
              {!isIncome ? (
                <SplitToggleSection
                  enabled={splitEnabled}
                  onToggleEnabled={setSplitEnabled}
                  totalPaidPaise={enteredPaise}
                  splitMode={splitMode}
                  onChangeSplitMode={setSplitMode}
                  friends={splitFriends}
                  onChangeFriends={setSplitFriends}
                />
              ) : null}

              {/* Optional Note & Tax Tag */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionHeaderLabel}>Note and tax tag</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={
                    isIncome
                      ? 'e.g. Annual bonus, Q3 invoice #4829'
                      : 'e.g. Dinner with team, medical receipt'
                  }
                  placeholderTextColor={palette.textMuted}
                  style={styles.standardTextInput}
                />

                <View style={styles.taxTagsRow}>
                  <Text style={styles.taxTagPrompt}>Tax Section:</Text>
                  {(['80C', '80D', 'HRA'] as const).map((tag) => (
                    <Pressable
                      key={tag}
                      onPress={() => setTaxTag(taxTag === tag ? null : tag)}
                      style={[
                        styles.taxPill,
                        taxTag === tag && styles.taxPillActive,
                      ]}>
                      <Text
                        style={[
                          styles.taxPillText,
                          taxTag === tag && styles.taxPillTextActive,
                        ]}>
                        {tag}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View
              style={[
                styles.dockedFooter,
                { paddingBottom: keyboardOpen ? 10 : Math.max(12, Math.min(insets.bottom, 40)) },
              ]}>
              <MotionButton
                onPress={handleSave}
                disabled={saving}
                accessibilityState={{ busy: saving }}
                style={[styles.saveButton, isIncome && styles.saveButtonIncome]}>
                <Text style={[styles.saveButtonText, isIncome && styles.saveButtonTextIncome]}>
                  {actionLabel}
                </Text>
              </MotionButton>
            </View>
          </Animated.View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>

    {feedbackData && (
      <TransactionFeedbackModal
        visible={feedbackData.visible}
        direction={feedbackData.direction}
        amountPaise={feedbackData.amountPaise}
        merchant={feedbackData.merchant}
        onClose={handleFeedbackClose}
      />
    )}

    {postSplitPrompt ? (
      <Modal
        visible={true}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setPostSplitPrompt(null);
          onClose();
        }}>
        <View style={styles.splitPromptOverlay}>
          <View style={styles.splitPromptCard}>
            <Text style={styles.splitPromptTitle}>
              Saved! Friends owe you {formatPaise(postSplitPrompt.receivablePaise)}
            </Text>
            <Text style={styles.splitPromptSub}>
              {postSplitPrompt.title} • Paid {formatPaise(postSplitPrompt.totalPaidPaise)} (Your share{' '}
              {formatPaise(postSplitPrompt.mySharePaise)})
            </Text>

            <View style={styles.splitPromptList}>
              {postSplitPrompt.debtors.map((d) => (
                <View key={d.id} style={styles.splitPromptRow}>
                  <View>
                    <Text style={styles.splitPromptName}>{d.friendName}</Text>
                    <Text style={styles.splitPromptOwed}>{formatPaise(d.owedPaise)}</Text>
                  </View>

                  <Pressable
                    onPress={async () => {
                      const msg = buildSplitReminderMessage({
                        friendName: d.friendName,
                        title: postSplitPrompt.title,
                        totalPaidPaise: postSplitPrompt.totalPaidPaise,
                        owedPaise: d.owedPaise,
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
                    }}
                    style={styles.waRemindBtn}>
                    <Text style={styles.waRemindText}>Ask on WhatsApp</Text>
                  </Pressable>
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => {
                setPostSplitPrompt(null);
                onClose();
              }}
              style={styles.splitPromptDoneBtn}>
              <Text style={styles.splitPromptDoneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    ) : null}

    <CategoryEditorModal
      visible={showCustomCatEditor}
      defaultType={isIncome ? 'income' : 'expense'}
      onClose={() => setShowCustomCatEditor(false)}
      onSave={async (data) => {
        const created = await createCategory(data);
        setSelectedCategoryId(created.id);
        setShowCustomCatEditor(false);
      }}
    />
  </>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    justifyContent: 'flex-end',
  },
  handle: {
    alignSelf: 'center', width: 40, height: 4, marginTop: 10,
    borderRadius: 2, backgroundColor: palette.borderStrong,
  },
  sheetContainer: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 560,
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: palette.borderHairline,
    height: '88%',
    maxHeight: '92%',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  typingSheet: {
    height: '96%',
    maxHeight: '96%',
  },
  sheetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    alignItems: 'center',
    gap: 3,
  },
  sheetTitle: {
    fontSize: 21,
    lineHeight: 32,
    fontWeight: '600',
    color: palette.textPrimary,
    letterSpacing: 0.2,
  },
  sheetTitleIncome: {
    color: palette.incomePositive,
  },
  resetBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: palette.textSecondary,
  },
  directionToggleContainer: {
    flexDirection: 'row',
    backgroundColor: palette.bgSubtle,
    borderRadius: 16,
    padding: 4,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  directionBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
  },
  directionBtnActiveDebit: {
    backgroundColor: palette.bgSurface,
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  directionBtnActiveCredit: {
    backgroundColor: palette.bgSurface,
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  directionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.textSecondary,
  },
  directionBtnTextActive: {
    color: palette.textPrimary,
  },
  scrollArea: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  amountHeroCard: {
    backgroundColor: palette.bgSubtle,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: palette.brandBorder,
    position: 'relative',
    overflow: 'hidden',
  },
  amountHeroCardIncome: {
    borderColor: palette.brandBorder,
  },
  amountTopMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: palette.textSecondary,
    letterSpacing: 0.2,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rupeePrefix: {
    fontSize: 32,
    fontWeight: '900',
  },
  rupeePrefixExpense: {
    color: palette.brandPrimary,
  },
  rupeePrefixIncome: {
    color: palette.incomePositive,
  },
  amountTextInput: {
    minWidth: 0,
    minHeight: 52,
    paddingHorizontal: 0,
    paddingVertical: 2,
    textAlignVertical: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    flex: 1,
    fontSize: 36,
    fontWeight: '600',
    color: palette.textPrimary,
    letterSpacing: 0.5,
  },
  errorBanner: {
    marginTop: 10,
    backgroundColor: palette.alertSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  errorBannerText: {
    color: palette.textPrimary,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeaderLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: palette.textSecondary,
    letterSpacing: 0.2,
  },
  sectionSubCount: {
    fontSize: 10,
    fontWeight: '600',
    color: palette.textMuted,
  },
  categoryScroll: {
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  categoryItem: {
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: 14,
    width: 68,
  },
  categoryItemSelected: {
    backgroundColor: palette.brandSoft,
  },
  categoryItemSelectedIncome: {
    backgroundColor: palette.brandSoft,
  },
  categoryName: {
    fontSize: 10.5,
    fontWeight: '600',
    color: palette.textSecondary,
    textAlign: 'center',
  },
  categoryNameSelected: {
    color: palette.brandPrimary,
    fontWeight: '800',
  },
  categoryNameSelectedIncome: {
    color: palette.incomePositive,
    fontWeight: '800',
  },
  standardTextInput: {
    minHeight: 48,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    color: palette.textPrimary,
    fontSize: 14,
  },
  accountChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  accountChip: {
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  accountChipSelected: {
    backgroundColor: palette.brandSoft,
    borderColor: palette.brandPrimary,
  },
  accountChipSelectedIncome: {
    backgroundColor: palette.brandSoft,
    borderColor: palette.brandPrimary,
  },
  accountChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  accountChipTextSelected: {
    color: palette.brandPrimary,
    fontWeight: '700',
  },
  accountChipTextSelectedIncome: {
    color: palette.incomePositive,
    fontWeight: '700',
  },
  taxTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  taxTagPrompt: {
    fontSize: 11,
    color: palette.textSecondary,
    fontWeight: '500',
  },
  taxPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: palette.bgSubtle,
  },
  taxPillActive: {
    backgroundColor: palette.brandSoft,
    borderWidth: 1,
    borderColor: palette.brandPrimary,
  },
  taxPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: palette.textSecondary,
  },
  taxPillTextActive: {
    color: palette.brandPrimary,
  },
  dockedFooter: {
    backgroundColor: palette.bgSubtle,
    borderTopWidth: 1,
    borderTopColor: palette.borderHairline,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 8,
  },
  saveButton: {
    backgroundColor: palette.brandPrimary,
    paddingVertical: 15,
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveButtonIncome: {
    backgroundColor: palette.brandPrimary,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.textInverse,
    letterSpacing: 0,
  },
  saveButtonTextIncome: {
    color: palette.textInverse,
  },
  categoryItemCustom: {
    borderStyle: 'dashed',
    borderColor: palette.borderHairline,
    backgroundColor: palette.bgSubtle,
  },
  categoryCustomIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  categoryCustomPlus: {
    color: palette.brandPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  splitPromptOverlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  splitPromptCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: palette.bgSubtle,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    padding: 20,
    gap: 12,
  },
  splitPromptTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  splitPromptSub: {
    fontSize: 13,
    color: palette.textSecondary,
    lineHeight: 18,
  },
  splitPromptList: {
    backgroundColor: palette.bgSurface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  splitPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  splitPromptName: {
    fontSize: 14,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  splitPromptOwed: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.brandPrimary,
  },
  waRemindBtn: {
    backgroundColor: palette.brandSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  waRemindText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: palette.incomePositive,
  },
  splitPromptDoneBtn: {
    backgroundColor: palette.brandPrimary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  splitPromptDoneText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: palette.textPrimary,
  },
}));
