import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { DarkPalette, LightPalette } from '@/constants/theme';
import { settingsRepo } from '@/data/repositories/settingsRepo';
import { DEFAULT_EXPERIENCE } from '@/domain/profile/types';

// Subscribe once for the whole UI, including modals and recycled transaction rows.
export function useAppearance() {
  const system = useColorScheme();
  const [experience, setExperience] = useState(DEFAULT_EXPERIENCE);
  useEffect(() => {
    let revision = 0;
    const refresh = () => {
      const current = ++revision;
      settingsRepo.get('experience').then((next) => {
        if (current === revision) setExperience(next);
      }).catch(() => {});
    };
    refresh();
    const unsubscribe = settingsRepo.subscribe(refresh);
    return () => { revision++; unsubscribe(); };
  }, []);

  return useMemo(() => {
    const preference = experience.themeMode ?? 'system';
    const isDark = (preference === 'system' ? system : preference) === 'dark';
    return { palette: isDark ? DarkPalette : LightPalette, isDark, preference, experience };
  }, [experience, system]);
}

export const AppearanceContext = createContext<ReturnType<typeof useAppearance> | null>(null);

export function useAppTheme() {
  const theme = useContext(AppearanceContext);
  if (!theme) throw new Error('Missing KasuPilot appearance provider');
  return theme;
}

// Build both palettes once instead of recreating styles on every render.
export function themedStyles<T>(factory: (palette: typeof LightPalette) => T) {
  const light = factory(LightPalette);
  const dark = factory(DarkPalette);
  return function useStyles() {
    return useAppTheme().isDark ? dark : light;
  };
}
