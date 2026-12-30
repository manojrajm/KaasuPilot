import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { AlertCircle, Bell, X } from 'lucide-react-native';

import { AlertItem } from '@/hooks/useHomeDashboard';
import { useAppTheme } from '@/hooks/useAppTheme';

interface AlertsTelemetryProps {
  alerts: AlertItem[];
  onDismiss: (id: string) => void;
  onPressAlert?: (alert: AlertItem) => void;
}

export function AlertsTelemetry({ alerts, onDismiss, onPressAlert }: AlertsTelemetryProps) {
  const { palette } = useAppTheme();

  if (alerts.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
        Updates ({alerts.length})
      </Text>

      <View style={styles.alertList}>
        {alerts.map((item) => {
          const isWarning = item.severity === 'warning';
          const accentColor = isWarning ? palette.cautionAmber : palette.alertCrimson;
          const softBg = isWarning ? palette.cautionSoft : palette.alertSoft;

          return (
            <Pressable
              key={item.id}
              onPress={() => onPressAlert?.(item)}
              style={({ pressed }) => [
                styles.alertItem,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
                pressed && styles.pressed,
              ]}>
              <View style={[styles.iconWrap, { backgroundColor: softBg }]}>
                {isWarning ? (
                  <Bell color={accentColor} size={17} strokeWidth={2} />
                ) : (
                  <AlertCircle color={accentColor} size={17} strokeWidth={2} />
                )}
              </View>

              <View style={styles.alertContent}>
                <Text style={[styles.alertTitle, { color: palette.textPrimary }]}>
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={[styles.alertSubtitle, { color: palette.textSecondary }]}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>

              <Pressable
                onPress={() => onDismiss(item.id)}
                hitSlop={10}
                style={[styles.dismissBtn, { backgroundColor: palette.bgSubtle }]}>
                <X color={palette.textSecondary} size={14} strokeWidth={2} />
              </Pressable>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 2,
  },
  alertList: {
    gap: 8,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    gap: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertContent: {
    flex: 1,
    gap: 2,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  alertSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  dismissBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
