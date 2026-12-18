import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { AppPalette, DarkPalette, LightPalette } from '@/constants/theme';
import { settingsRepo } from '@/data/repositories/settingsRepo';
import { ThemePreference } from '@/domain/profile/types';

/**
 * Resolves the active Warm Daylight (Light) or Quiet Charcoal (Dark) palette
 * from the user's saved theme preference ('system' | 'light' | 'dark').
 */
export function useAppTheme(): {
  palette: AppPalette;
  isDark: boolean;
  preference: ThemePreference;
} {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;

    const loadPref = () => {
      settingsRepo
        .get('experience')
        .then((exp) => {
          if (active) {
            setPreference(exp.themeMode ?? 'system');
          }
        })
        .catch(() => {
          if (active) setPreference('system');
        });
    };

    loadPref();
    const unsub = settingsRepo.subscribe(loadPref);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const resolvedMode: 'light' | 'dark' =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const isDark = resolvedMode === 'dark';
  const palette = isDark ? DarkPalette : LightPalette;

  return { palette, isDark, preference };
}
