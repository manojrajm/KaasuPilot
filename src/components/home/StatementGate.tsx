import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, ZoomOut, useAnimatedReaction, useAnimatedStyle, useReducedMotion,
  useDerivedValue, useSharedValue, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { usePathname, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppLock } from '@/components/security/LockProvider';
import { AmbientArt } from '@/components/ui/AmbientCanvas';
import { MotionButton } from '@/components/ui/Motion';
import { Text } from '@/components/ui/Typography';
import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import type { Statement } from '@/domain/budget/reportSchedule';
import { monthlyAutomationService as reports, type PreparedStatement } from '@/services/monthlyAutomationService';

const Entrance = createContext<SharedValue<number> | null>(null);
export function useStatementBalance(amount: number, delay = 0.15) {
  const progress = useContext(Entrance);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(20);
  useAnimatedReaction(
    () => reduced || !progress ? 20 : Math.max(0, Math.min(20, Math.floor((progress.value - delay) * 30))),
    (next, previous) => {
      if (next !== previous && (previous !== null || next !== 20)) scheduleOnRN(setStep, next);
    },
  );
  return step === 20 ? amount : Math.round(amount * step / 20);
}

export function useDashboardFill(percent: number, delay: number) {
  const progress = useContext(Entrance);
  const reduced = useReducedMotion();
  const amount = useDerivedValue(() => reduced ? percent : withTiming(percent, { duration: 280 }));
  return useAnimatedStyle(() => {
    const t = reduced || !progress ? 1 : Math.max(0, Math.min(1, (progress.value - delay) / 0.5));
    return { width: `${amount.value * t}%` as const };
  });
}

export function useStatementEntrance(delay: number, tilt = false) {
  const progress = useContext(Entrance);
  const reduced = useReducedMotion();
  return useAnimatedStyle(() => {
    const t = reduced || !progress ? 1 : Math.max(0, Math.min(1, (progress.value - delay) / 0.48));
    return { opacity: t, transform: tilt
      ? [{ perspective: 900 }, { rotateX: (8 * (1 - t)) + 'deg' }, { translateY: 16 * (1 - t) }]
      : [{ translateY: 16 * (1 - t) }] };
  });
}

type Phase = 'checking' | 'home' | 'preparing' | 'ready' | 'sending' | 'confirm' | 'success' | 'error';

function StatementButton({ label, onPress, secondary }: { label: string; onPress: () => void; secondary?: boolean }) {
  const { palette: p } = useAppTheme();
  return (
    <MotionButton onPress={onPress} style={[s.button, !secondary && { backgroundColor: p.brandPrimary }]}>
      <Text style={[s.label, { color: secondary ? p.brandPrimary : p.textInverse }]}>{label}</Text>
    </MotionButton>
  );
}

export function StatementGate({ children }: React.PropsWithChildren) {
  const { unlocked } = useAppLock();
  const { palette: p, experience } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const router = useRouter();
  const path = usePathname();
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [phase, setPhase] = useState<Phase>('checking');
  const [item, setItem] = useState<PreparedStatement>();
  const [queue, setQueue] = useState<Statement[]>([]);
  const [opening, setOpening] = useState(false);
  const [message, setMessage] = useState('');
  const [savedCount, setSavedCount] = useState(0);
  const progress = useSharedValue(1);
  const deferred = useRef(false);
  const busy = useRef(false);
  const initialCheck = useRef(true);
  const visible = phase !== 'home';
  const enabled = unlocked && active && Platform.OS !== 'web';

  const prepare = useCallback(async (pending: Statement[]) => {
    setQueue(pending);
    setMessage('');
    setPhase('preparing');
    setItem(undefined);
    const prepared = await reports.prepare(pending[0]);
    setItem(prepared);
    setPhase('ready');
  }, []);

  const check = useCallback(async (selection?: Statement[]) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const pending = selection ?? await reports.check();
      if (pending.length) await prepare(pending);
      else {
        if (initialCheck.current && !reduced) {
          progress.set(0);
          progress.set(withTiming(1, { duration: 930, easing: Easing.linear }));
        }
        setPhase('home');
      }
      initialCheck.current = false;
    } catch {
      setPhase('error');
    } finally {
      busy.current = false;
    }
  }, [prepare, progress, reduced]);

  // A folder picker, spreadsheet app or share sheet can itself trigger a resume.
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!enabled) deferred.current = false;
    if (enabled && !deferred.current && (phase === 'checking' || phase === 'home')) void check();
  }, [enabled, phase, check]);

  useEffect(() => {
    if (!visible || !enabled) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible, enabled]);

  useEffect(() => {
    if (!enabled || phase !== 'success') return;
    if (experience.hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const timer = setTimeout(() => {
      if (queue.length) {
        void check();
        return;
      }
      if (path !== '/') router.dismissTo('/');
      progress.set(0);
      progress.set(withTiming(1, { duration: reduced ? 0 : 930, easing: Easing.linear }));
      setPhase('home');
    }, 1500);
    return () => clearTimeout(timer);
  }, [enabled, phase, experience.hapticsEnabled, queue.length, check, path, router, progress, reduced]);

  async function submit(open: boolean, confirmed = false, all = false) {
    if (!item || busy.current) return;
    busy.current = true;
    setPhase('sending');
    setOpening(open);
    setMessage('');
    try {
      const rest = queue.filter(p => p.start !== item.statement.start || p.end !== item.statement.end);
      const selected = all ? [item.statement, ...rest] : [item.statement];
      let count = 0;
      for (const statement of selected) {
        const current = count === 0 ? item : await reports.prepare(statement);
        setItem(current);
        const result = confirmed ? 'saved' : await reports.deliver(current, open);
        if (result === 'cancelled') {
          setMessage('No folder selected. Your statement is still ready.');
          setPhase('ready');
          return;
        }
        if (result === 'confirm') {
          setPhase('confirm');
          return;
        }
        setQueue(await reports.complete(statement));
        setItem(undefined);
        count++;
      }
      setItem(item);
      setSavedCount(count);
      setPhase('success');
    } catch {
      setPhase('error');
    } finally {
      busy.current = false;
    }
  }

  const dashboard = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : 0.74 + 0.26 * progress.value,
    transform: [{ scale: reduced ? 1 : 0.965 + 0.035 * progress.value }],
  }));
  const meta = item?.meta;
  const blocked = visible && Platform.OS !== 'web';

  return (
    <Entrance.Provider value={progress}>
      <Animated.View pointerEvents={blocked ? 'none' : 'auto'} accessibilityElementsHidden={blocked}
        importantForAccessibility={blocked ? 'no-hide-descendants' : 'auto'} style={[s.fill, dashboard]}>
        {children}
      </Animated.View>
      {blocked && (
        <Animated.View accessibilityViewIsModal exiting={FadeOut.duration(reduced ? 80 : 310)}
          style={[StyleSheet.absoluteFill, { backgroundColor: p.bgCanvas }]}>
          <AmbientArt scene={phase === 'success' ? 'loans' : 'home'} />
          {enabled && phase !== 'checking' && (
            <ScrollView contentContainerStyle={[s.center, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
              showsVerticalScrollIndicator={false}>
              <Animated.View entering={reduced ? FadeIn.duration(90) : FadeInDown.duration(320)}
                exiting={reduced ? FadeOut.duration(80) : ZoomOut.duration(240)}
                style={[s.panel, { backgroundColor: phase === 'success' ? p.incomeSoft : p.bgSurface, borderColor: p.borderHairline }]}>
                <Animated.View key={phase} accessibilityLiveRegion="polite" style={s.body}
                  entering={reduced ? FadeIn.duration(80) : FadeInDown.duration(220)}>
                  {phase === 'ready' && meta ? (
                    <>
                      <Text style={[s.kicker, { color: p.brandPrimary }]}>
                        {item.statement.kind === 'monthly' ? 'MONTHLY STATEMENT' : 'SALARY CYCLE'}
                      </Text>
                      <Text style={[s.title, { color: p.textPrimary }]}>{meta.monthLabel}</Text>
                      <View style={[s.summary, { borderColor: p.borderHairline }]}>
                        <Text style={{ color: p.textSecondary }}>Net savings</Text>
                        <Text adjustsFontSizeToFit numberOfLines={1} style={[s.amount, { color: p.textPrimary }]}>
                          {formatPaise(meta.netSavingsPaise, { showPaise: true })}
                        </Text>
                        {([['Income', meta.totalIncomePaise], ['Expenses', meta.totalSpentPaise]] as const).map(([label, n]) => (
                          <View style={s.row} key={label}>
                            <Text style={{ color: p.textSecondary }}>{label}</Text>
                            <Text style={[s.label, { color: p.textPrimary }]}>{formatPaise(n, { showPaise: true })}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={{ color: p.textSecondary }}>
                        {message || (queue.length > 1 ? queue.length + ' statements pending. You can preview each period.' :
                          'Your Excel statement is ready.')}
                      </Text>
                      <StatementButton label="Download Excel" onPress={() => submit(false)} />
                      {queue.length > 1 && Platform.OS === 'android' &&
                        <StatementButton label="Download all statements" onPress={() => submit(false, false, true)} secondary />}
                      <StatementButton label="Open in spreadsheet app" onPress={() => submit(true)} secondary />
                      {queue.length > 1 && <StatementButton label="Preview next period"
                        onPress={() => void check([...queue.slice(1), queue[0]])} secondary />}
                    </>
                  ) : phase === 'confirm' ? (
                    <>
                      <Text style={[s.title, { color: p.textPrimary }]}>{opening ? 'Did the statement open?' : 'Did you save the file?'}</Text>
                      <Text style={{ color: p.textSecondary }}>{meta?.monthLabel}</Text>
                      <StatementButton label={opening ? 'Yes, opened' : 'Yes, saved'} onPress={() => submit(opening, true)} />
                      <StatementButton label={'Go back'} onPress={() => setPhase('ready')} secondary />
                    </>
                  ) : phase === 'success' ? (
                    <>
                      <Text style={[s.kicker, { color: p.incomePositive }]}>{opening ? 'FILE OPENED' : 'DOWNLOAD COMPLETE'}</Text>
                      <Text style={[s.title, { color: p.textPrimary }]}>{savedCount > 1 ? savedCount + ' statements saved.' :
                        opening ? 'Statement opened.' : 'Statement saved.'}</Text>
                      {savedCount === 1 && <Text style={{ color: p.textSecondary }}>{meta?.monthLabel}</Text>}
                      <View style={[s.line, { backgroundColor: p.incomePositive }]} />
                      <Text style={{ color: p.textSecondary }}>{queue.length ? 'Next statement…' : 'Returning to dashboard…'}</Text>
                    </>
                  ) : phase === 'error' ? (
                    <>
                      <Text style={[s.title, { color: p.textPrimary }]}>Statement still pending</Text>
                      <Text style={{ color: p.textSecondary }}>Check available storage and folder access, then retry.</Text>
                      <StatementButton label={'Retry'} onPress={() => void check()} />
                      {item && <StatementButton label="Open with another app" onPress={() => submit(true)} secondary />}
                      <StatementButton label={'Keep pending for next launch'} onPress={() => { deferred.current = true; setPhase('home'); }} secondary />
                    </>
                  ) : (
                    <>
                      <ActivityIndicator color={p.brandPrimary} />
                      <Text style={[s.label, { color: p.textPrimary, textAlign: 'center' }]}>
                        {phase === 'preparing' ? 'Preparing your Excel statement…' : opening ? 'Opening statement…' : 'Saving statement…'}
                      </Text>
                    </>
                  )}
                </Animated.View>
              </Animated.View>
            </ScrollView>
          )}
        </Animated.View>
      )}
    </Entrance.Provider>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  center: { flexGrow: 1, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' },
  panel: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: 26, padding: 24 },
  body: { gap: 15 },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1.6 },
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.6 },
  summary: { gap: 10, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 20 },
  amount: { fontSize: 32, fontWeight: '700', marginBottom: 8, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' },
  label: { fontSize: 15, fontWeight: '600' },
  button: { minHeight: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  line: { height: 3, borderRadius: 2 },
});
