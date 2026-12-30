import { useAppTheme } from '@/hooks/useAppTheme';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { FloatingNavBar } from '@/components/nav/FloatingNavBar';

export default function AppTabs() {
  const { palette } = useAppTheme();
  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
          animationDuration: 220,
          contentStyle: { backgroundColor: palette.bgCanvas },
        }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="transactions" options={{ animation: 'none' }} />
        <Stack.Screen name="loans" options={{ animation: 'none' }} />
        <Stack.Screen name="profile" options={{ animation: 'none' }} />
        <Stack.Screen name="explore" options={{ animation: 'none' }} />
      </Stack>
      <FloatingNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    height: '100%',
  },
});
