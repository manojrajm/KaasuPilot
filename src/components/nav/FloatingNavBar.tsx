import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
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
  const { palette } = useAppTheme();
  const [showAddModal, setShowAddModal] = useState(false);

  const isHome = pathname === '/' || pathname === '' || pathname === '/index';
  const isTxns = pathname === '/transactions';
  const isLoans = pathname === '/loans';
  const isProfile = pathname === '/profile';

  const activeColor = palette.brandPrimary;
  const inactiveColor = palette.textSecondary;

  const navigateTo = (path: string) => {
    if (Platform.OS !== 'web') {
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
          {/* Home */}
          <Pressable
            onPress={() => navigateTo('/')}
            style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
            <View
              style={[
                styles.iconPill,
                isHome && { backgroundColor: palette.brandSoft },
              ]}>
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
          </Pressable>

          {/* Activity / Transactions */}
          <Pressable
            onPress={() => navigateTo('/transactions')}
            style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
            <View
              style={[
                styles.iconPill,
                isTxns && { backgroundColor: palette.brandSoft },
              ]}>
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
          </Pressable>

          {/* Center Primary Add Action */}
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }
              setShowAddModal(true);
            }}
            style={({ pressed }) => [styles.centerAddWrap, pressed && styles.pressed]}
            accessibilityLabel="Add transaction">
            <View
              style={[
                styles.addPill,
                { backgroundColor: palette.brandPrimary },
              ]}>
              <AddPlusIcon color={palette.textInverse} size={22} />
            </View>
          </Pressable>

          {/* Loans */}
          <Pressable
            onPress={() => navigateTo('/loans')}
            style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
            <View
              style={[
                styles.iconPill,
                isLoans && { backgroundColor: palette.brandSoft },
              ]}>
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
          </Pressable>

          {/* Profile */}
          <Pressable
            onPress={() => navigateTo('/profile')}
            style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
            <View
              style={[
                styles.iconPill,
                isProfile && { backgroundColor: palette.brandSoft },
              ]}>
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
          </Pressable>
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
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  iconPill: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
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
    width: 48,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
});
