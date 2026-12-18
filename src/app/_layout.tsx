import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { VideoSplashOverlay } from '@/components/video-splash';
import AppTabs from '@/components/app-tabs';
import { LockProvider } from '@/components/security/LockProvider';
import { useAppTheme } from '@/hooks/useAppTheme';
import { notificationService } from '@/services/notificationService';
import { smsBackgroundReceiver } from '@/services/smsBackgroundReceiver';
import { smsInboxScanner } from '@/services/smsInboxScanner';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const { isDark } = useAppTheme();
  // The lock screen waits for the intro video, so the biometric prompt never covers it.
  const [splashDone, setSplashDone] = useState(false);
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    notificationService
      .init()
      .then(() => {
        return notificationService.reconcileEmiReminders();
      })
      .catch((err) => {
        console.warn('[NotificationService] Init error:', err);
      });

    smsBackgroundReceiver.init();
    return smsInboxScanner.startAutoScan();
  }, []);

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LockProvider deferPrompt={!splashDone}>
        <AppTabs />
      </LockProvider>
      {!splashDone ? <VideoSplashOverlay onFinish={handleSplashFinish} /> : null}
    </ThemeProvider>
  );
}
