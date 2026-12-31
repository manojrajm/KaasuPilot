import { useStatementEntrance } from '@/components/home/StatementGate';
import { useAmbientCanvas } from '@/components/ui/AmbientCanvas';
import { TabPage, useStage } from '@/components/ui/Presentation';
import Animated, { useSharedValue, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, interpolate, Extrapolation } from 'react-native-reanimated';
import { formatPaise } from '@/domain/money/format';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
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
import { formatShortDate } from '@/utils/date';

export default function HomeScreen() {
  const headerEntrance = useStatementEntrance(0);
  const activityEntrance = useStatementEntrance(0.51);
  const ambient = useAmbientCanvas('home');
  const router = useRouter();
  const safeAreaInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { palette } = useAppTheme();
  const gutter = width < 360 ? 16 : 20;
  const heroWidth = Math.min(width - gutter * 2, MaxContentWidth);
  const { accounts, byId: accountsById } = useAccounts();

  const [showVideoModal, setShowVideoModal] = useState(false);
  const stage = useStage();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showSplitLedger, setShowSplitLedger] = useState(false);
  const [splitSmsTx, setSplitSmsTx] = useState<Transaction | null>(null);
  const [linkCreditTx, setLinkCreditTx] = useState<Transaction | null>(null);
  const [originY, setOriginY] = useState<number>();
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
    totalIncomePaise,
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


  const reduced = useReducedMotion();
  const heroTop = useSharedValue(0);
  const distance = useSharedValue(0);
  const { scrollY } = ambient;
  const scrollHome = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
    distance.set(event.contentOffset.y - heroTop.value);
  });
  const balanceHeader = useAnimatedStyle(() => ({
    opacity: reduced ? Number(distance.value >= 96)
      : interpolate(distance.value, [64, 96], [0, 1], Extrapolation.CLAMP),
  }));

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
    (item: TransactionItem, y: number) => {
      setOriginY(y);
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

  const handleVoiceEntry = useCallback(() => {
    setHudModal({
      visible: true,
      title: 'Voice entry',
      subtitle:
        'Voice entry is not available yet. Tap Add to enter an amount and a name.',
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
        'Receipt scanning is not available yet. Tap Add to record the merchant and total.',
      icon: '📸',
      badge: 'Receipt scan',
      accentColor: palette.brandPrimary,
      buttonText: 'Got it',
    });
  }, [palette.brandPrimary]);

  return (
    <TabPage index={0} style={[styles.screenContainer, { backgroundColor: palette.bgCanvas }]} onTouchStart={ambient.onTouchStart}>
      {ambient.background}
      {showVideoModal && (
        <VideoSplashOverlay onFinish={() => setShowVideoModal(false)} />
      )}

      <Animated.ScrollView
        onScroll={scrollHome}
        scrollEventThrottle={16}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: gutter },
          {
            paddingTop: Math.max(safeAreaInsets.top, Spacing.three),
            paddingBottom: safeAreaInsets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
        bounces={true}>
        <View style={styles.contentWrapper}>
          <Animated.View style={headerEntrance}>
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
          </Animated.View>

          <SalaryBalanceHero
            scrollDistance={distance}
            onPosition={(y) => { heroTop.set(y); }}
            salaryCard={salaryCard}
            userName={profile.name}
            availablePaise={availablePaise}
            salaryPaise={salaryPaise}
            totalIncomePaise={totalIncomePaise}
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

          <SpendingVelocityGauge
            telemetry={spendingVelocity}
            hasSalary={salaryPaise > 0}
            onPressDetails={() => router.push(salaryPaise > 0 ? '/explore' : '/profile')}
          />

          <QuickActionDock
            onPressAddManual={(event) => { stage.remember(event); setShowAddModal(true); }}
            onPressVoice={handleVoiceEntry}
            onPressScan={handleScanOcr}
            onPressSms={() => setShowSmsModal(true)}
            onPressReplayVideo={() => setShowVideoModal(true)}
            smsPendingCount={smsPendingCount}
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
              setOriginY(undefined);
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

          <Animated.View style={activityEntrance}>
            <RecentTransactionsFeed
              transactions={transactions}
              onPressViewAll={() => router.push('/transactions')}
              onPressTransaction={handleTransactionPress}
            />
          </Animated.View>
        </View>
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.balanceBar, balanceHeader, {
          backgroundColor: palette.bgSurface,
          paddingTop: safeAreaInsets.top + 8,
          borderBottomColor: palette.borderHairline,
        }]}>
        <Text style={{ color: palette.textSecondary }}>KasuPilot</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.balance, {
          color: isOverspent ? palette.alertCrimson : palette.textPrimary,
        }]}>{formatPaise(availablePaise)}</Text>
      </Animated.View>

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
          await addTransaction({
            ...data,
            txnDate: new Date().toISOString(),
            source: 'manual',
            status: 'confirmed',
          });
        }}
      />

      <TransactionDetailModal
        visible={selectedDetailTx !== null}
        originY={originY}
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
    </TabPage>
  );
}

const styles = StyleSheet.create({
  balanceBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  balance: {
    flexShrink: 1, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'],
  },
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  contentWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 12,
  },
});
