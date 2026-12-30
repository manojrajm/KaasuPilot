import { useReveal } from './Presentation';
import Animated from 'react-native-reanimated';
import { MotionSurface } from '@/components/ui/Motion';
import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lock,
  Mic,
  ScanLine,
  Trash2,
  X,
} from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

export interface TeslaHudModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icon?: string;
  badge?: string;
  accentColor?: string;
  buttonText?: string;
  onClose: () => void;
}

function renderContextualIcon(icon: string | undefined, color: string) {
  if (icon === '✓' || icon === '🏦') {
    return <CheckCircle2 color={color} size={28} strokeWidth={2} />;
  }
  if (icon === '⚠' || icon === '⚠️') {
    return <AlertTriangle color={color} size={28} strokeWidth={2} />;
  }
  if (icon === '🔒') {
    return <Lock color={color} size={28} strokeWidth={2} />;
  }
  if (icon === '🎙️') {
    return <Mic color={color} size={28} strokeWidth={2} />;
  }
  if (icon === '📸') {
    return <ScanLine color={color} size={28} strokeWidth={2} />;
  }
  if (icon === '🗑️') {
    return <Trash2 color={color} size={28} strokeWidth={2} />;
  }
  return <Info color={color} size={28} strokeWidth={2} />;
}

export function TeslaHudModal({
  visible,
  title,
  subtitle,
  icon,
  badge,
  accentColor,
  buttonText = 'Got it',
  onClose,
}: TeslaHudModalProps) {
  const { palette } = useAppTheme();

  const reveal = useReveal(visible, onClose, 'info');
  if (!visible) return null;

  const resolvedAccent = accentColor || palette.brandPrimary;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={reveal.dismiss}>
      <Animated.View style={[{ flex: 1 }, reveal.backdrop]}>
      <Pressable
        onPress={reveal.dismiss}
        style={[styles.overlay, { backgroundColor: palette.bgModalOverlay }]}>
        <MotionSurface
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.dialogCard,
            reveal.surface,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
              shadowColor: palette.shadowColor,
            },
          ]}>
          {/* Top Bar */}
          <View style={styles.headerRow}>
            {badge ? (
              <Text style={[styles.badgeText, { color: palette.textSecondary }]}>
                {badge}
              </Text>
            ) : (
              <View />
            )}

            <Pressable
              onPress={reveal.dismiss}
              style={[styles.closeBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <X color={palette.textSecondary} size={16} strokeWidth={2} />
            </Pressable>
          </View>

          {/* Icon + Copy */}
          <Animated.View style={[styles.bodySection, reveal.content]}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: `${resolvedAccent}18` },
              ]}>
              {renderContextualIcon(icon, resolvedAccent)}
            </View>

            <Text style={[styles.titleText, { color: palette.textPrimary }]}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitleText, { color: palette.textSecondary }]}>
                {subtitle}
              </Text>
            ) : null}
          </Animated.View>

          {/* Primary Action Button */}
          <Pressable
            onPress={reveal.dismiss}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: palette.brandPrimary },
              pressed && styles.btnPressed,
            ]}>
            <Text style={[styles.primaryBtnText, { color: palette.textInverse }]}>
              {buttonText}
            </Text>
          </Pressable>
        </MotionSurface>
      </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 372,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodySection: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  titleText: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitleText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
