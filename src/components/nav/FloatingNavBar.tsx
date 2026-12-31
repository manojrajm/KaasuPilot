import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { useStatementEntrance } from '@/components/home/StatementGate';
import { useStage } from '@/components/ui/Presentation';
import { AddTransactionModal } from '@/components/transaction/AddTransactionModal';
import { transactionRepo } from '@/data/repositories/transactionRepo';
import type { TransactionDirection } from '@/domain/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AddPlusIcon, HomeIcon, MoreIcon, SummaryIcon, TxnsIcon } from './NavBarIcons';
import { CurvedTabBackground } from './CurvedTabBackground';
import { AnimatedTabItem } from './AnimatedTabItem';
import { useTabWave } from './useTabWave';
import { ROW_LIMIT, TAB_HEIGHT } from './tabGeometry';

const tabs = [
  { label: 'Home', path: '/', Icon: HomeIcon },
  { label: 'Activity', path: '/transactions', Icon: TxnsIcon },
  { label: 'Add', path: null, Icon: AddPlusIcon },
  { label: 'Loans', path: '/loans', Icon: SummaryIcon },
  { label: 'Profile', path: '/profile', Icon: MoreIcon },
] as const;

export function FloatingNavBar() {
  const entrance = useStatementEntrance(0.5);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const stage = useStage();
  const { experience } = useAppTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [typing, setTyping] = useState(() => Keyboard.isVisible());
  const { width: initialWidth } = useWindowDimensions();
  const [width, setWidth] = useState(initialWidth);
  const bottom = Math.max(insets.bottom, 8);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  // The route remains selected underneath Add, including on Android back.
  const route = pathname === '/index' || !pathname ? '/' : pathname;
  const selected = tabs.findIndex(tab => tab.path === (showAddModal ? null : route));

  const { frame, moveTo, reduced } = useTabWave(selected);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const cancel = () => {
      if (pending.current === null) return false;
      clearTimeout(pending.current);
      pending.current = null;
      return true;
    };
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!cancel()) return false;
      moveTo(selected);
      return true;
    });
    return () => { cancel(); back.remove(); };
  }, [moveTo, selected]);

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
      <Animated.View
        onLayout={event => {
          const measured = event.nativeEvent.layout.width;
          if (measured > 0) setWidth(measured);
        }}
        style={[styles.dock, entrance, { paddingBottom: bottom }, typing && !showAddModal && styles.hidden]}>
        <CurvedTabBackground width={width} height={TAB_HEIGHT + bottom} frame={frame} />
        <View style={styles.row}>
          {tabs.map(({ label, Icon, path }, index) => (
            <AnimatedTabItem
              key={label}
              label={label}
              Icon={Icon}
              action={path === null}
              active={selected === index}
              index={index}
              frame={frame}
              onPress={event => {
                if (pending.current !== null) {
                  clearTimeout(pending.current);
                  pending.current = null;
                }
                moveTo(index);
                if (index === selected) return;
                if (experience.hapticsEnabled && Platform.OS !== 'web') {
                  const feedback = path ? Haptics.selectionAsync() : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  feedback.catch(() => {});
                }
                const { pageX, pageY } = event.nativeEvent;
                const navigate = () => {
                  pending.current = null;
                  if (path) router.push(path);
                  else {
                    stage.remember({ nativeEvent: { pageX, pageY } });
                    setShowAddModal(true);
                  }
                };
                // Give the outgoing icon time to recede before mounting the
                // next screen. Only the most recent tap can commit a route.
                if (reduced || selected < 0) navigate();
                else pending.current = setTimeout(navigate, 100 + 30 * Math.abs(index - selected));
              }}
            />
          ))}
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 1000 },
  row: { height: TAB_HEIGHT, flexDirection: 'row', maxWidth: ROW_LIMIT, width: '100%', alignSelf: 'center' },
  hidden: { display: 'none' },
});
