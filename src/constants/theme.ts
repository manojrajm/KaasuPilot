/**
 * Semantic design system tokens for KasuPilot.
 * Warm ivory and midnight blue palettes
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
  bgCanvas: '#F7F6F2',
  bgSurface: '#FFFFFF',
  bgElevated: '#FFFFFF',
  bgSubtle: '#EDEFF4',
  bgModalOverlay: 'rgba(12, 22, 49, 0.34)',
  borderHairline: '#DEE2EB',
  borderStrong: '#A5B0C7',
  textPrimary: '#121C32',
  textSecondary: '#526078',
  textMuted: '#606B80',
  textInverse: '#FFFFFF',
  brandPrimary: '#2549C7',
  brandSoft: '#E7EDFF',
  brandBorder: '#BECFFF',
  incomePositive: '#08664D',
  incomeSoft: '#DBF4E9',
  expenseNeutral: '#121C32',
  cautionAmber: '#935008',
  cautionSoft: '#FFF1D5',
  alertCrimson: '#AE302D',
  alertSoft: '#FFE9E7',
  chartGrid: '#DEE2EB',
  chartAxis: '#526078',
  chartIncome: '#08664D',
  chartExpense: '#315BD8',
  chartCumulative: '#6650AB',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#DEE2EB',
  shadowColor: '#101B38',
};

export const DarkPalette: AppPalette = {
  mode: 'dark',
  bgCanvas: '#0C111D',
  bgSurface: '#161E2E',
  bgElevated: '#1B2538',
  bgSubtle: '#222D42',
  bgModalOverlay: 'rgba(2, 6, 18, 0.58)',
  borderHairline: '#303C52',
  borderStrong: '#586883',
  textPrimary: '#F5F7FC',
  textSecondary: '#B4C0D6',
  textMuted: '#9BAAC4',
  textInverse: '#0B183E',
  brandPrimary: '#ACC2FF',
  brandSoft: '#243667',
  brandBorder: '#42588A',
  incomePositive: '#74DEB5',
  incomeSoft: '#143F3A',
  expenseNeutral: '#F5F7FC',
  cautionAmber: '#FFD18F',
  cautionSoft: '#453520',
  alertCrimson: '#FFA19A',
  alertSoft: '#492531',
  chartGrid: '#303C52',
  chartAxis: '#B4C0D6',
  chartIncome: '#74DEB5',
  chartExpense: '#ACC2FF',
  chartCumulative: '#BFACFF',
  tabBarBg: '#161E2E',
  tabBarBorder: '#303C52',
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

export const BottomTabInset = Platform.select({ ios: 76, android: 72, default: 72 }) ?? 72;
export const MaxContentWidth = 560;
