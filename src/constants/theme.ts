/**
 * Semantic design system tokens for KasuPilot.
 * Warm daylight (Light Mode) and quiet charcoal (Dark Mode) palettes
 * designed for everyday financial clarity and native ergonomics.
 */

import '@/global.css';

import { Platform } from 'react-native';

export interface AppPalette {
  mode: 'light' | 'dark';
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgSubtle: string;
  bgModalOverlay: string;
  borderHairline: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  brandPrimary: string;
  brandSoft: string;
  brandBorder: string;
  incomePositive: string;
  incomeSoft: string;
  expenseNeutral: string;
  cautionAmber: string;
  cautionSoft: string;
  alertCrimson: string;
  alertSoft: string;
  chartGrid: string;
  chartAxis: string;
  chartIncome: string;
  chartExpense: string;
  chartCumulative: string;
  tabBarBg: string;
  tabBarBorder: string;
  shadowColor: string;
}

export const LightPalette: AppPalette = {
  mode: 'light',
  bgCanvas: '#F6F7F4',
  bgSurface: '#FFFFFF',
  bgElevated: '#FFFFFF',
  bgSubtle: '#EFEFEA',
  bgModalOverlay: 'rgba(17, 24, 39, 0.45)',
  borderHairline: 'rgba(17, 24, 39, 0.08)',
  borderStrong: 'rgba(17, 24, 39, 0.14)',
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#8B929E',
  textInverse: '#FFFFFF',
  brandPrimary: '#0F766E',
  brandSoft: '#E6F4F1',
  brandBorder: 'rgba(15, 118, 110, 0.25)',
  incomePositive: '#15803D',
  incomeSoft: '#DCFCE7',
  expenseNeutral: '#111827',
  cautionAmber: '#B45309',
  cautionSoft: '#FEF3C7',
  alertCrimson: '#B91C1C',
  alertSoft: '#FEE2E2',
  chartGrid: 'rgba(17, 24, 39, 0.07)',
  chartAxis: '#6B7280',
  chartIncome: '#0F766E',
  chartExpense: '#D97706',
  chartCumulative: '#4F46E5',
  tabBarBg: 'rgba(255, 255, 255, 0.96)',
  tabBarBorder: 'rgba(17, 24, 39, 0.09)',
  shadowColor: '#0F172A',
};

export const DarkPalette: AppPalette = {
  mode: 'dark',
  bgCanvas: '#0F1115',
  bgSurface: '#181B20',
  bgElevated: '#1E2229',
  bgSubtle: '#22262E',
  bgModalOverlay: 'rgba(0, 0, 0, 0.65)',
  borderHairline: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  textPrimary: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  textInverse: '#0F1115',
  brandPrimary: '#14B8A6',
  brandSoft: 'rgba(20, 184, 166, 0.14)',
  brandBorder: 'rgba(20, 184, 166, 0.3)',
  incomePositive: '#34D399',
  incomeSoft: 'rgba(52, 211, 153, 0.14)',
  expenseNeutral: '#F3F4F6',
  cautionAmber: '#FBBF24',
  cautionSoft: 'rgba(251, 191, 36, 0.14)',
  alertCrimson: '#F87171',
  alertSoft: 'rgba(248, 113, 113, 0.14)',
  chartGrid: 'rgba(255, 255, 255, 0.07)',
  chartAxis: '#9CA3AF',
  chartIncome: '#14B8A6',
  chartExpense: '#F59E0B',
  chartCumulative: '#818CF8',
  tabBarBg: 'rgba(24, 27, 32, 0.96)',
  tabBarBorder: 'rgba(255, 255, 255, 0.09)',
  shadowColor: '#000000',
};

export const Colors = {
  light: {
    text: LightPalette.textPrimary,
    background: LightPalette.bgCanvas,
    backgroundElement: LightPalette.bgSurface,
    backgroundSelected: LightPalette.bgSubtle,
    textSecondary: LightPalette.textSecondary,
  },
  dark: {
    text: DarkPalette.textPrimary,
    background: DarkPalette.bgCanvas,
    backgroundElement: DarkPalette.bgSurface,
    backgroundSelected: DarkPalette.bgSubtle,
    textSecondary: DarkPalette.textSecondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 58, android: 72, default: 72 }) ?? 72;
export const MaxContentWidth = 800;
