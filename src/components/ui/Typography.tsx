import React, { createContext, useContext } from 'react';
import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTamil_600SemiBold } from '@expo-google-fonts/noto-sans-tamil/600SemiBold';

const Ready = createContext(false);

export function Typography({ children }: React.PropsWithChildren) {
  const [ready] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
    Manrope_600SemiBold, Manrope_700Bold,
    NotoSansTamil_400Regular, NotoSansTamil_600SemiBold,
  });
  return <Ready.Provider value={ready}>{children}</Ready.Provider>;
}

export function Text({ children, style, ...props }: TextProps) {
  const ready = useContext(Ready);
  const spec = StyleSheet.flatten(style);
  if (!ready || spec?.fontFamily || !spec?.fontSize) {
    return <NativeText {...props} style={style}>{children}</NativeText>;
  }
  const size = spec.fontSize;
  const weight = spec.fontWeight === 'bold' ? 700 : Number(spec.fontWeight) || 400;
  const tamil = (value: React.ReactNode) => typeof value === 'string' && /[஀-௿]/.test(value);
  const isTamil = Array.isArray(children) ? children.some(tamil) : tamil(children);
  const fontFamily = isTamil
    ? weight >= 500 ? 'NotoSansTamil_600SemiBold' : 'NotoSansTamil_400Regular'
    : size >= 20 && weight >= 500
      ? weight >= 700 ? 'Manrope_700Bold' : 'Manrope_600SemiBold'
      : weight >= 600 ? 'Inter_600SemiBold' : weight >= 500 ? 'Inter_500Medium' : 'Inter_400Regular';
  return (
    <NativeText {...props} style={[style, { fontFamily, fontWeight: 'normal' },
      isTamil && { lineHeight: Math.ceil(size * 1.55), letterSpacing: 0 }]}>
      {children}
    </NativeText>
  );
}
