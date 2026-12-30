import { useReducedMotion } from 'react-native-reanimated';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { FloatingNavBar } from '@/components/nav/FloatingNavBar';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function AppTabs() {
  const reduced = useReducedMotion();
  const { palette } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: palette.bgCanvas }]}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduced ? 'none' : 'slide_from_right',
          animationDuration: 300,
          contentStyle: { backgroundColor: palette.bgCanvas },
        }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="transactions" options={{ animation: 'none' }} />
        <Stack.Screen name="loans" options={{ animation: 'none' }} />
        <Stack.Screen name="profile" options={{ animation: 'none' }} />
        <Stack.Screen name="explore" />
        <Stack.Screen name="cards/[id]" options={{ animation: reduced ? "none" : "fade" }} />
      </Stack>
      <FloatingNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
});
