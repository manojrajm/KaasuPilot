import Animated from 'react-native-reanimated';
import { useAmbientCanvas } from '@/components/ui/AmbientCanvas';
import { themedStyles } from '@/hooks/useAppTheme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipGroup, ChipOption, Field, PrimaryButton } from '@/components/forms/FormFields';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { loanRepo } from '@/data/repositories/loanRepo';
import { calculateEmi } from '@/domain/loans/amortisation';
import {
  emiTooLowToRepay,
  outstandingAfter,
} from '@/domain/loans/schedule';
import { formatPaise } from '@/domain/money/format';
import { paiseFromRupees, rupeesFromPaise } from '@/domain/money/paise';
import { LoanType } from '@/domain/types';
import { useAccounts } from '@/hooks/useAccounts';

const LOAN_TYPE_OPTIONS: ChipOption<LoanType>[] = [
  { value: 'home', label: '🏠 Home', color: '#00F0FF' },
  { value: 'auto', label: '🚗 Auto', color: '#FFD700' },
  { value: 'personal', label: '💳 Personal', color: '#00E676' },
  { value: 'gold', label: '🪙 Gold', color: '#FFB800' },
  { value: 'education', label: '🎓 Education', color: '#8A96AD' },
];

const LENDER_PRESETS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Indian Bank',
  'Other',
];

export default function LoanFormScreen() {
  const ambient = useAmbientCanvas('loans');
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width - Spacing.four * 2, MaxContentWidth, 480);

  const { accounts } = useAccounts();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState<LoanType>('auto');
  const [lenderPreset, setLenderPreset] = useState('State Bank of India');
  const [customLender, setCustomLender] = useState('');

  const [principalRupees, setPrincipalRupees] = useState('');
  const [ratePercent, setRatePercent] = useState('');
  const [tenureMonthsStr, setTenureMonthsStr] = useState('');

  // First EMI Date: DD, MM, YYYY
  const now = new Date();
  const [firstEmiDay, setFirstEmiDay] = useState(String(now.getDate()).padStart(2, '0'));
  const [firstEmiMonth, setFirstEmiMonth] = useState(String(now.getMonth() + 1).padStart(2, '0'));
  const [firstEmiYear, setFirstEmiYear] = useState(String(now.getFullYear()));

  // EMI Settings
  const [emiIsCustom, setEmiIsCustom] = useState(false);
  const [customEmiRupees, setCustomEmiRupees] = useState('');

  // Instalments paid & Outstanding
  const [monthsPaidStr, setMonthsPaidStr] = useState('0');
  const [enteredBalance, setEnteredBalance] = useState<string | null>(null);

  // Processing Fee & Account
  const [feeRupees, setFeeRupees] = useState('0');
  const [accountChoice, setSelectedAccountId] = useState('');
  const selectedAccountId = accountChoice || accounts[0]?.id || '';

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Account options for EMI debiting
  const accountOptions: ChipOption<string>[] = useMemo(() => {
    return accounts.map((a) => ({
      value: a.id,
      label: a.name,
      color: a.color ?? '#00F0FF',
    }));
  }, [accounts]);

  // Load existing loan in edit mode
  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadLoan() {
      try {
        const loan = await loanRepo.getById(id!);
        if (!loan) {
          Alert.alert('Loan Not Found', 'Could not locate this loan record.');
          if (active) router.back();
          return;
        }

        if (!active) return;
        setName(loan.name);
        setType(loan.type);

        if (LENDER_PRESETS.includes(loan.lender)) {
          setLenderPreset(loan.lender);
        } else {
          setLenderPreset('Other');
          setCustomLender(loan.lender);
        }

        setPrincipalRupees(rupeesFromPaise(loan.principalPaise).toString());
        setRatePercent((loan.annualRateBps / 100).toFixed(2));
        setTenureMonthsStr(loan.tenureMonths.toString());

        // Compute first EMI date from loan.startDate (startDate is 1 month before first EMI)
        const start = new Date(loan.startDate);
        const firstEmiDate = new Date(start.getFullYear(), start.getMonth() + 1, loan.dueDayOfMonth);
        setFirstEmiDay(String(firstEmiDate.getDate()).padStart(2, '0'));
        setFirstEmiMonth(String(firstEmiDate.getMonth() + 1).padStart(2, '0'));
        setFirstEmiYear(String(firstEmiDate.getFullYear()));

        setEmiIsCustom(Boolean(loan.emiIsCustom));
        setCustomEmiRupees(rupeesFromPaise(loan.emiPaise).toString());

        setMonthsPaidStr(loan.monthsPaid.toString());
        setEnteredBalance(rupeesFromPaise(loan.balancePaise).toString());

        setFeeRupees(rupeesFromPaise(loan.processingFeePaise ?? 0).toString());
        setSelectedAccountId(loan.accountId);
      } catch (err) {
        console.error('Failed to load loan', err);
        Alert.alert('Error', 'Failed to load loan.');
        if (active) router.back();
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLoan();
    return () => {
      active = false;
    };
  }, [id, router]);

  // Computed Values
  const principalPaise = paiseFromRupees(parseFloat(principalRupees.trim()) || 0);
  const annualRateBps = Math.round((parseFloat(ratePercent.trim()) || 0) * 100);
  const tenureMonths = parseInt(tenureMonthsStr.trim(), 10) || 0;
  const monthsPaid = parseInt(monthsPaidStr.trim(), 10) || 0;

  const autoEmiPaise = useMemo(() => {
    return calculateEmi(principalPaise, annualRateBps, tenureMonths);
  }, [principalPaise, annualRateBps, tenureMonths]);

  const activeEmiPaise = emiIsCustom
    ? paiseFromRupees(parseFloat(customEmiRupees.trim()) || 0)
    : autoEmiPaise;

  // A loaded or manually edited balance takes precedence, even when cleared.
  const balanceRupees = useMemo(() => {
    if (enteredBalance !== null) return enteredBalance;
    if (isEdit || principalPaise <= 0 || annualRateBps <= 0 || activeEmiPaise <= 0) return '';
    const suggested = outstandingAfter(principalPaise, annualRateBps, activeEmiPaise, monthsPaid);
    return rupeesFromPaise(suggested).toString();
  }, [enteredBalance, isEdit, principalPaise, annualRateBps, activeEmiPaise, monthsPaid]);

  // Check if EMI is too low
  const isEmiTooLow = useMemo(() => {
    const bal = paiseFromRupees(parseFloat(balanceRupees.trim()) || 0);
    return emiTooLowToRepay(bal, annualRateBps, activeEmiPaise);
  }, [balanceRupees, annualRateBps, activeEmiPaise]);

  // Tenure hint in years
  const tenureHint = useMemo(() => {
    if (!tenureMonths) return 'e.g. 60 for 5 years';
    const yrs = (tenureMonths / 12).toFixed(1).replace(/\.0$/, '');
    return `${tenureMonths} months ≈ ${yrs} years`;
  }, [tenureMonths]);

  // Validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = 'Loan name is required';
    if (lenderPreset === 'Other' && !customLender.trim()) {
      newErrors.customLender = 'Enter lender name';
    }

    if (principalPaise <= 0) newErrors.principal = 'Enter a valid principal amount';
    if (annualRateBps <= 0) newErrors.rate = 'Enter interest rate';
    if (tenureMonths <= 0) newErrors.tenure = 'Enter tenure in months';

    const d = parseInt(firstEmiDay, 10);
    const m = parseInt(firstEmiMonth, 10);
    const y = parseInt(firstEmiYear, 10);
    if (isNaN(d) || d < 1 || d > 31 || isNaN(m) || m < 1 || m > 12 || isNaN(y) || y < 2000) {
      newErrors.firstEmi = 'Enter a valid date (DD / MM / YYYY)';
    }

    if (activeEmiPaise <= 0) newErrors.emi = 'EMI must be greater than zero';
    if (monthsPaid < 0 || monthsPaid > tenureMonths) {
      newErrors.monthsPaid = `Must be between 0 and ${tenureMonths}`;
    }

    const bal = paiseFromRupees(parseFloat(balanceRupees.trim()) || 0);
    if (bal < 0) newErrors.balance = 'Outstanding cannot be negative';

    if (isEmiTooLow) {
      newErrors.emi = 'EMI does not even cover monthly interest!';
    }

    if (!selectedAccountId) {
      newErrors.account = 'Select an account to debit EMIs from';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSubmitting(true);

    try {
      const lender = lenderPreset === 'Other' ? customLender.trim() : lenderPreset;
      const d = parseInt(firstEmiDay, 10);
      const m = parseInt(firstEmiMonth, 10) - 1;
      const y = parseInt(firstEmiYear, 10);
      const firstEmiDate = new Date(y, m, d);

      const balPaise = paiseFromRupees(parseFloat(balanceRupees.trim()) || 0);
      const feePaise = paiseFromRupees(parseFloat(feeRupees.trim()) || 0);

      const input = {
        name: name.trim(),
        type,
        lender,
        principalPaise,
        annualRateBps,
        tenureMonths,
        firstEmiDate,
        emiPaise: activeEmiPaise,
        emiIsCustom,
        monthsPaid,
        balancePaise: balPaise,
        processingFeePaise: feePaise,
        accountId: selectedAccountId,
      };

      if (isEdit && id) {
        await loanRepo.update(id, input);
      } else {
        await loanRepo.create(input);
      }

      router.back();
    } catch (err: any) {
      console.error('Failed to save loan', err);
      Alert.alert('Save Failed', err?.message || 'Could not save loan to database.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Loan',
      'Are you sure you want to delete this loan record? Existing past EMI transaction entries in your ledger will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await loanRepo.remove(id!);
              router.back();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete loan.');
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color="#00F0FF" />
      </View>
    );
  }

  const lenderOptions: ChipOption<string>[] = LENDER_PRESETS.map((p) => ({
    value: p,
    label: p,
    color: '#00F0FF',
  }));

  const emiToggleOptions: ChipOption<boolean>[] = [
    { value: false, label: '⚡ Auto-Calculate' },
    { value: true, label: '✏️ Bank Custom' },
  ];

  return (
    <View style={styles.screen} onTouchStart={ambient.onTouchStart}>
      {ambient.background}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.ScrollView onScroll={ambient.onScroll} scrollEventThrottle={16}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, Spacing.three),
              paddingBottom: insets.bottom + BottomTabInset + Spacing.six + 48,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={[styles.header, { width: contentWidth }]}>
            <Pressable onPress={() => router.back()} hitSlop={10}>
              <Text style={styles.backBtn}>‹ Cockpit</Text>
            </Pressable>
            <Text style={styles.headerTitle}>{isEdit ? 'EDIT LOAN' : 'New loan'}</Text>
            <View style={{ width: 44 }} />
          </View>

          {/* Form Card 1: Identity */}
          <View style={[styles.sectionCard, { width: contentWidth }]}>
            <Text style={styles.cardHeaderTitle}>1. Loan details</Text>

            <Field
              label="Loan name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Tata Nexon EV Loan"
              error={errors.name}
            />

            <ChipGroup
              label="Loan type"
              options={LOAN_TYPE_OPTIONS}
              selected={type}
              onSelect={setType}
            />

            <ChipGroup
              label="Lender"
              options={lenderOptions}
              selected={lenderPreset}
              onSelect={setLenderPreset}
              scrollable
            />

            {lenderPreset === 'Other' ? (
              <Field
                label="Custom lender name"
                value={customLender}
                onChangeText={setCustomLender}
                placeholder="e.g. Bajaj Finserv"
                error={errors.customLender}
              />
            ) : null}
          </View>

          {/* Form Card 2: Financial Terms */}
          <View style={[styles.sectionCard, { width: contentWidth }]}>
            <Text style={styles.cardHeaderTitle}>2. PRINCIPAL & INTEREST</Text>

            <Field
              label="Loan amount (principal)"
              value={principalRupees}
              onChangeText={setPrincipalRupees}
              placeholder="e.g. 1200000"
              prefix="₹"
              keyboardType="numeric"
              error={errors.principal}
            />

            <View style={styles.row}>
              <Field
                label="Interest rate (% P.A.)"
                value={ratePercent}
                onChangeText={setRatePercent}
                placeholder="e.g. 8.75"
                suffix="%"
                keyboardType="numeric"
                error={errors.rate}
                style={{ flex: 1 }}
              />

              <Field
                label="Tenure (months)"
                value={tenureMonthsStr}
                onChangeText={setTenureMonthsStr}
                placeholder="60"
                keyboardType="number-pad"
                hint={tenureHint}
                error={errors.tenure}
                style={{ flex: 1 }}
              />
            </View>
          </View>

          {/* Form Card 3: Timeline & EMI */}
          <View style={[styles.sectionCard, { width: contentWidth }]}>
            <Text style={styles.cardHeaderTitle}>3. Repayment schedule</Text>

            {/* First EMI Date */}
            <View>
              <Text style={styles.inputGroupLabel}>First EMI date</Text>
              <View style={styles.dateRow}>
                <Field
                  label="Day"
                  value={firstEmiDay}
                  onChangeText={setFirstEmiDay}
                  placeholder="DD"
                  keyboardType="number-pad"
                  maxLength={2}
                  style={{ flex: 1 }}
                />
                <Field
                  label="Month"
                  value={firstEmiMonth}
                  onChangeText={setFirstEmiMonth}
                  placeholder="MM"
                  keyboardType="number-pad"
                  maxLength={2}
                  style={{ flex: 1 }}
                />
                <Field
                  label="Year"
                  value={firstEmiYear}
                  onChangeText={setFirstEmiYear}
                  placeholder="YYYY"
                  keyboardType="number-pad"
                  maxLength={4}
                  style={{ flex: 1.4 }}
                />
              </View>
              {errors.firstEmi ? <Text style={styles.errorInline}>{errors.firstEmi}</Text> : null}
            </View>

            {/* EMI Mode Toggle */}
            <ChipGroup
              label="Monthly EMI"
              options={emiToggleOptions}
              selected={emiIsCustom}
              onSelect={setEmiIsCustom}
            />

            {emiIsCustom ? (
              <Field
                label="Bank's exact monthly EMI"
                value={customEmiRupees}
                onChangeText={setCustomEmiRupees}
                placeholder="e.g. 24500"
                prefix="₹"
                keyboardType="numeric"
                hint="Use exact monthly instalment figure from sanction letter"
                error={errors.emi}
              />
            ) : (
              <View style={styles.computedEmiBox}>
                <Text style={styles.computedEmiLabel}>Estimated EMI</Text>
                <Text style={styles.computedEmiValue}>{formatPaise(autoEmiPaise)} / mo</Text>
                <Text style={styles.computedEmiSub}>
                  Exact mathematical reducing-balance calculation based on tenure and APR.
                </Text>
                {errors.emi ? <Text style={styles.errorInline}>{errors.emi}</Text> : null}
              </View>
            )}

            {/* Instalments Paid */}
            <Field
              label="EMIs paid"
              value={monthsPaidStr}
              onChangeText={setMonthsPaidStr}
              placeholder="0"
              keyboardType="number-pad"
              hint={`Completed instalments (0 to ${tenureMonths})`}
              error={errors.monthsPaid}
            />
          </View>

          {/* Form Card 4: Ledger & Balances */}
          <View style={[styles.sectionCard, { width: contentWidth }]}>
            <Text style={styles.cardHeaderTitle}>4. Payment account</Text>

            <Field
              label="Outstanding balance"
              value={balanceRupees}
              onChangeText={setEnteredBalance}
              placeholder="0.00"
              prefix="₹"
              keyboardType="numeric"
              hint="Check latest net principal balance from loan statement"
              error={errors.balance}
            />

            <Field
              label="Processing fee (optional)"
              value={feeRupees}
              onChangeText={setFeeRupees}
              placeholder="0.00"
              prefix="₹"
              keyboardType="numeric"
            />

            {/* Debit Account Chips */}
            <ChipGroup
              label="Pay EMI from account"
              options={accountOptions}
              selected={selectedAccountId}
              onSelect={setSelectedAccountId}
            />
            {errors.account ? <Text style={styles.errorInline}>{errors.account}</Text> : null}
          </View>

          {/* Save & Actions */}
          <View style={[{ width: contentWidth, gap: Spacing.three, marginTop: Spacing.two }]}>
            <PrimaryButton
              label={isEdit ? 'UPDATE LOAN FACILITY' : 'Commission loan to cockpit'}
              tone="accent"
              loading={submitting}
              onPress={handleSave}
            />

            {isEdit ? (
              <PrimaryButton
                label="Delete loan"
                tone="danger"
                loading={deleting}
                onPress={handleDelete}
              />
            ) : null}
          </View>
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bgCanvas },
  center: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: { alignItems: 'center', gap: Spacing.four, paddingHorizontal: Spacing.four },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { color: palette.brandPrimary, fontSize: 15, fontWeight: '700' },
  headerTitle: { color: palette.textPrimary, fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  sectionCard: {
    backgroundColor: palette.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  cardHeaderTitle: { color: palette.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  row: { flexDirection: 'row', gap: Spacing.three },
  dateRow: { flexDirection: 'row', gap: Spacing.two },
  inputGroupLabel: { color: palette.textSecondary, fontSize: 11, fontWeight: '700', marginBottom: 8, letterSpacing: 0.2 },
  computedEmiBox: {
    backgroundColor: palette.brandSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: 14,
    padding: Spacing.three,
    gap: 4,
  },
  computedEmiLabel: { color: palette.brandPrimary, fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  computedEmiValue: { color: palette.textPrimary, fontSize: 22, fontWeight: '900' },
  computedEmiSub: { color: palette.textSecondary, fontSize: 11, lineHeight: 15 },
  errorInline: { color: palette.alertCrimson, fontSize: 11, fontWeight: '600', marginTop: 4 },
}));