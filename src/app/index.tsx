import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertsTelemetry } from '@/components/home/AlertsTelemetry';
import { HomeTopBar } from '@/components/home/HomeTopBar';
import { LiveSmsRadarCard } from '@/components/home/LiveSmsRadarCard';
import { LoanCockpitCard } from '@/components/home/LoanCockpitCard';
import { QuickActionDock } from '@/components/home/QuickActionDock';
import { RecentTransactionsFeed } from '@/components/home/RecentTransactionsFeed';
import { SalaryBalanceHero } from '@/components/home/SalaryBalanceHero';
import { SalaryRolloverCard } from '@/components/home/SalaryRolloverCard';
import { SmsReviewModal } from '@/components/home/SmsReviewModal';
import { FriendsReceivableCard } from '@/components/split/FriendsReceivableCard';
import { FriendsSplitLedgerModal } from '@/components/split/FriendsSplitLedgerModal';
import { LinkSplitRepaymentModal } from '@/components/split/LinkSplitRepaymentModal';
import { SplitExistingTxnModal } from '@/components/split/SplitExistingTxnModal';
import { SpendingVelocityGauge } from '@/components/telemetry/SpendingVelocityGauge';
import { AddTransactionModal } from '@/components/transaction/AddTransactionModal';
import { TransactionDetailModal } from '@/components/transaction/TransactionDetailModal';
import { TeslaHudModal } from '@/components/ui/TeslaHudModal';
import { VideoSplashOverlay } from '@/components/video-splash';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { Transaction } from '@/domain/types';
import { useAccounts } from '@/hooks/useAccounts';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AlertItem, TransactionItem, useHomeDashboard } from '@/hooks/useHomeDashboard';
import { useSplits } from '@/hooks/useSplits';
import { monthlyAutomationService } from '@/services/monthlyAutomationService';
import { formatShortDate } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const safeAreaInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { palette } = useAppTheme();
  const heroWidth = Math.min(width - Spacing.three * 2, MaxContentWidth, 420);
  const { accounts, byId: accountsById } = useAccounts();

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showSplitLedger, setShowSplitLedger] = useState(false);
  const [splitSmsTx, setSplitSmsTx] = useState<Transaction | null>(null);
  const [linkCreditTx, setLinkCreditTx] = useState<Transaction | null>(null);
  const [selectedDetailTx, setSelectedDetailTx] = useState<Transaction | null>(null);
  const {
    openDebtors,
    settledSplits,
    totalReceivablePaise,
    settleDebtor,
  } = useSplits();

  const [hudModal, setHudModal] = useState<{
    visible: boolean;
    title: string;
    subtitle?: string;
    icon?: string;
    badge?: string;
    accentColor?: string;
    buttonText?: string;
  }>({
    visible: false,
    title: '',
  });

  const closeHudModal = useCallback(() => {
    setHudModal((prev) => ({ ...prev, visible: false }));
  }, []);

  const {
    profile,
    salaryCard,
    cycle,
    availablePaise,
    salaryPaise,
    extraIncomePaise,
    spentPaise,
    carriedInPaise,
    usedPercent,
    isOverspent,
    daysToNextSalary,
    pendingRollover,
    savingsPaise,
    resolveRollover,
    nextEmi,
    alerts,
    dismissAlert,
    markEmiPaid,
    transactions,
    recentTransactions,
    addTransaction,
    deleteTransaction,
    smsPendingCount,
    pendingSmsTransactions,
    spendingVelocity,
    approveSms,
    dismissSms,
  } = useHomeDashboard();

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(12));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    monthlyAutomationService.checkAndGenerateMonthlyReport().catch((err) => {
      console.warn('[Home] Monthly report automation error:', err);
    });
  }, []);

  const handleAlertPress = useCallback(
    (alert: AlertItem) => {
      const isWarning = alert.severity === 'warning';
      const isAlert = alert.severity === 'alert';
      setHudModal({
        visible: true,
        title: alert.title,
        subtitle: alert.subtitle || 'Please review this recent activity.',
        icon: isAlert ? '⚠️' : isWarning ? '🏦' : 'ℹ️',
        badge: isAlert ? 'Spending alert' : 'Upcoming bill',
        accentColor: isAlert
          ? palette.alertCrimson
          : isWarning
          ? palette.cautionAmber
          : palette.brandPrimary,
        buttonText: 'Got it',
      });
    },
    [palette.alertCrimson, palette.brandPrimary, palette.cautionAmber]
  );

  const handleTransactionPress = useCallback(
    (item: TransactionItem) => {
      const tx = recentTransactions.find((t) => t.id === item.id);
      if (tx) setSelectedDetailTx(tx);
    },
    [recentTransactions]
  );

  const handlePayEmi = useCallback(async () => {
    if (!nextEmi) return;
    const loanName = nextEmi.loanName;
    const result = await markEmiPaid();
    if (result.ok) {
      setHudModal({
        visible: true,
        title: 'EMI payment recorded',
        subtitle: `Recorded your ${loanName} instalment and updated your balance.`,
        icon: '✓',
        badge: 'Payment saved',
        accentColor: palette.incomePositive,
        buttonText: 'Done',
      });
    } else {
      setHudModal({
        visible: true,
        title: 'Could not record payment',
        subtitle: result.reason,
        icon: '⚠️',
        badge: 'Action needed',
        accentColor: palette.alertCrimson,
        buttonText: 'Close',
      });
    }
  }, [markEmiPaid, nextEmi, palette.alertCrimson, palette.incomePositive]);

  const handleAddManual = useCallback(() => {
    setShowAddModal(true);
  }, []);

  const handleVoiceEntry = useCallback(() => {
    setHudModal({
      visible: true,
      title: 'Voice entry',
      subtitle:
        'Try saying: "Swiggy 250 for lunch" or "Salary credited 68,000". Voice recognition runs privately on your phone.',
      icon: '🎙️',
      badge: 'Voice input',
      accentColor: palette.brandPrimary,
      buttonText: 'Got it',
    });
  }, [palette.brandPrimary]);

  const handleScanOcr = useCallback(() => {
    setHudModal({
      visible: true,
      title: 'Receipt scanner',
      subtitle:
        'Scan any paper bill or receipt to automatically fill in the merchant name, date, and total amount.',
      icon: '📸',
      badge: 'Receipt scan',
      accentColor: palette.brandPrimary,
      buttonText: 'Got it',
    });
  }, [palette.brandPrimary]);

  return (
    <View style={[styles.screenContainer, { backgroundColor: palette.bgCanvas }]}>
      {showVideoModal && (
        <VideoSplashOverlay onFinish={() => setShowVideoModal(false)} />
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(safeAreaInsets.top, Spacing.three),
            paddingBottom: safeAreaInsets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
        bounces={true}>
        <Animated.View
          style={[
            styles.contentWrapper,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}>
          <HomeTopBar
            userName={profile.name}
            onPressMenu={() => router.push('/profile')}
            onPressAnalytics={() => router.push('/explore')}
            onPressLock={() => {
              setHudModal({
                visible: true,
                title: 'Your data is protected',
                subtitle:
                  'Biometric lock and on-device encryption keep your finances private on this phone.',
                icon: '🔒',
                badge: 'Security status',
                accentColor: palette.brandPrimary,
                buttonText: 'Done',
              });
            }}
            onPressSettings={() => router.push('/profile')}
          />

          {pendingRollover ? (
            <SalaryRolloverCard
              previousBalancePaise={pendingRollover.previousBalancePaise}
              onCarryForward={() => resolveRollover('carry')}
              onMoveToSavings={() => resolveRollover('savings')}
            />
          ) : null}

          <AlertsTelemetry
            alerts={alerts}
            onDismiss={dismissAlert}
            onPressAlert={handleAlertPress}
          />

          <SalaryBalanceHero
            salaryCard={salaryCard}
            userName={profile.name}
            availablePaise={availablePaise}
            salaryPaise={salaryPaise}
            extraIncomePaise={extraIncomePaise}
            spentPaise={spentPaise}
            carriedInPaise={carriedInPaise}
            usedPercent={usedPercent}
            isOverspent={isOverspent}
            daysToNextSalary={daysToNextSalary}
            savingsPaise={savingsPaise}
            nextSalaryDateStr={cycle ? formatShortDate(cycle.end) : undefined}
            width={heroWidth}
          />

          {spendingVelocity && salaryPaise > 0 ? (
            <SpendingVelocityGauge
              telemetry={spendingVelocity}
              onPressDetails={() => router.push('/explore')}
            />
          ) : null}

          <QuickActionDock
            onPressAddManual={handleAddManual}
            onPressVoice={handleVoiceEntry}
            onPressScan={handleScanOcr}
            onPressSms={() => setShowSmsModal(true)}
            onPressReplayVideo={() => setShowVideoModal(true)}
            smsPendingCount={smsPendingCount}
          />

          <LiveSmsRadarCard
            pendingTransactions={pendingSmsTransactions}
            accountsById={accountsById}
            accounts={accounts}
            openDebtors={openDebtors}
            onConfirm={approveSms}
            onDismiss={dismissSms}
            onSplitSms={(tx) => setSplitSmsTx(tx)}
            onLinkCreditSms={(tx) => setLinkCreditTx(tx)}
            onOpenFullInbox={() => setShowSmsModal(true)}
            onOpenEditModal={(tx) => {
              setSelectedDetailTx(tx);
            }}
          />

          <FriendsReceivableCard
            totalReceivablePaise={totalReceivablePaise}
            openDebtors={openDebtors}
            onPress={() => setShowSplitLedger(true)}
          />

          {nextEmi ? (
            <LoanCockpitCard
              nextEmi={nextEmi}
              onPayEmi={handlePayEmi}
              onViewLoanDetail={() => router.push('/loans')}
              onViewLoanHealth={() => router.push('/loans')}
            />
          ) : null}

          <RecentTransactionsFeed
            transactions={transactions}
            onPressViewAll={() => router.push('/transactions')}
            onPressTransaction={handleTransactionPress}
          />
        </Animated.View>
      </ScrollView>

      <TeslaHudModal
        visible={hudModal.visible}
        title={hudModal.title}
        subtitle={hudModal.subtitle}
        icon={hudModal.icon}
        badge={hudModal.badge}
        accentColor={hudModal.accentColor}
        buttonText={hudModal.buttonText}
        onClose={closeHudModal}
      />

      <AddTransactionModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={async (data) => {
          try {
            await addTransaction({
              ...data,
              txnDate: new Date().toISOString(),
              source: 'manual',
              status: 'confirmed',
            });
          } catch (error) {
            console.error('Failed to save transaction', error);
          }
        }}
      />

      <TransactionDetailModal
        visible={selectedDetailTx !== null}
        transaction={selectedDetailTx}
        onClose={() => setSelectedDetailTx(null)}
        onDelete={async (id) => {
          setSelectedDetailTx(null);
          const deleted = await deleteTransaction(id);
          setHudModal({
            visible: true,
            title: deleted ? 'Transaction deleted' : 'Transaction not found',
            subtitle: deleted
              ? 'This entry has been removed from your records.'
              : 'This record was already deleted.',
            icon: '🗑️',
            badge: 'Updated',
            accentColor: palette.alertCrimson,
            buttonText: 'Done',
          });
        }}
      />

      <SmsReviewModal
        visible={showSmsModal}
        onClose={() => setShowSmsModal(false)}
        pendingTransactions={pendingSmsTransactions}
        accounts={accounts}
        accountsById={accountsById}
        openDebtors={openDebtors}
        onApprove={approveSms}
        onDismiss={dismissSms}
      />

      <FriendsSplitLedgerModal
        visible={showSplitLedger}
        onClose={() => setShowSplitLedger(false)}
        openDebtors={openDebtors}
        settledSplits={settledSplits}
        totalReceivablePaise={totalReceivablePaise}
        accountsById={accountsById}
        payerName={profile.name}
        onSettleDebtor={settleDebtor}
      />

      <SplitExistingTxnModal
        visible={splitSmsTx !== null}
        transaction={splitSmsTx}
        accountName={splitSmsTx ? accountsById[splitSmsTx.accountId]?.name : undefined}
        onClose={() => setSplitSmsTx(null)}
      />

      <LinkSplitRepaymentModal
        visible={linkCreditTx !== null}
        creditTxn={linkCreditTx}
        accountName={linkCreditTx ? accountsById[linkCreditTx.accountId]?.name : undefined}
        openDebtors={openDebtors}
        onClose={() => setLinkCreditTx(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 14,
  },
});
