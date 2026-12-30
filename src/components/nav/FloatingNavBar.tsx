import { useStage } from '@/components/ui/Presentation';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { MotionButton } from '@/components/ui/Motion';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';

import { AddPlusIcon, HomeIcon, MoreIcon, SummaryIcon, TxnsIcon } from './NavBarIcons';
import { AddTransactionModal } from '@/components/transaction/AddTransactionModal';
import { transactionRepo } from '@/data/repositories/transactionRepo';
import { TransactionDirection } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';

export function FloatingNavBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const stage = useStage();
  const { palette, experience } = useAppTheme();
  const [showAddModal, setShowAddModal] = useState(false);

  const isHome = pathname === '/' || pathname === '' || pathname === '/index';
  const isTxns = pathname === '/transactions';
  const isLoans = pathname === '/loans';
  const isProfile = pathname === '/profile';

  const activeColor = palette.brandPrimary;
  const inactiveColor = palette.textSecondary;

  const selected = isHome ? 0 : isTxns ? 1 : isLoans ? 3 : isProfile ? 4 : -1;
  const indicator = useAnimatedStyle(() => ({
    opacity: selected < 0 ? 0 : 1,
    left: withTiming(Math.max(0, selected) * 20 + '%', { duration: 180 }),
  }));

  const navigateTo = (path: string) => {
    if (experience.hapticsEnabled && Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    if (path === '/' && isHome) return;
    if (path === '/transactions' && isTxns) return;
    if (path === '/loans' && isLoans) return;
    if (path === '/profile' && isProfile) return;
    router.push(path as never);
  };

  const handleSaveTransaction = async (data: {
    merchant: string;
    amountPaise: number;
    direction: TransactionDirection;
    categoryId: string;
    accountId: string;
    note?: string;
    taxTag?: '80C' | '80D' | 'HRA' | null;
  }) => {
    await transactionRepo.create({
      ...data,
      txnDate: new Date().toISOString(),
      source: 'manual',
      status: 'confirmed',
    });
  };

  return (
    <>
      <AddTransactionModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleSaveTransaction}
      />

      <View
        style={[
          styles.dockWrapper,
          {
            backgroundColor: palette.tabBarBg,
            borderTopColor: palette.tabBarBorder,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}>
        <View style={styles.tabsRow}>
          <Animated.View pointerEvents="none" style={[styles.indicator, indicator]}>
            <View style={[styles.selectionLine, { backgroundColor: palette.brandPrimary }]} />
          </Animated.View>
          {/* Home */}
          <MotionButton
            onPress={() => navigateTo('/')}
            style={styles.tabItem}>
            <View
              style={styles.iconPill}>
              <HomeIcon
                color={isHome ? activeColor : inactiveColor}
                size={20}
                focused={isHome}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: isHome ? activeColor : inactiveColor },
                isHome && styles.tabLabelActive,
              ]}>
              Home
            </Text>
          </MotionButton>

          {/* Activity / Transactions */}
          <MotionButton
            onPress={() => navigateTo('/transactions')}
            style={styles.tabItem}>
            <View
              style={styles.iconPill}>
              <TxnsIcon
                color={isTxns ? activeColor : inactiveColor}
                size={20}
                focused={isTxns}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: isTxns ? activeColor : inactiveColor },
                isTxns && styles.tabLabelActive,
              ]}>
              Activity
            </Text>
          </MotionButton>

          {/* Center Primary Add Action */}
          <MotionButton
            onPress={(event) => {
              stage.remember(event);
              if (experience.hapticsEnabled && Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }
              setShowAddModal(true);
            }}
            style={styles.centerAddWrap}
            accessibilityLabel="Add transaction">
            <View
              style={[
                styles.addPill,
                { backgroundColor: palette.brandPrimary },
              ]}>
              <AddPlusIcon color={palette.textInverse} size={22} />
            </View>
          </MotionButton>

          {/* Loans */}
          <MotionButton
            onPress={() => navigateTo('/loans')}
            style={styles.tabItem}>
            <View
              style={styles.iconPill}>
              <SummaryIcon
                color={isLoans ? activeColor : inactiveColor}
                size={20}
                focused={isLoans}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: isLoans ? activeColor : inactiveColor },
                isLoans && styles.tabLabelActive,
              ]}>
              Loans
            </Text>
          </MotionButton>

          {/* Profile */}
          <MotionButton
            onPress={() => navigateTo('/profile')}
            style={styles.tabItem}>
            <View
              style={styles.iconPill}>
              <MoreIcon
                color={isProfile ? activeColor : inactiveColor}
                size={20}
                focused={isProfile}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: isProfile ? activeColor : inactiveColor },
                isProfile && styles.tabLabelActive,
              ]}>
              Profile
            </Text>
          </MotionButton>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 10,
  },
  tabsRow: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  indicator: {
    position: 'absolute',
    width: '20%',
    top: 4,
    alignItems: 'center',
  },
  tabItem: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  selectionLine: { width: 26, height: 3, borderRadius: 2 },
  iconPill: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  centerAddWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPill: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
