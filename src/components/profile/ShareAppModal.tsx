import { sheetIn } from '@/components/ui/Motion';
import Animated from 'react-native-reanimated';
import React, { useEffect, useRef, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

export const KASUPILOT_RELEASE_URL =
  'https://github.com/manojrajm/KaasuPilot/releases/tag/v2.5.1';

const SHARE_INVITE_MESSAGE =
  `Try KasuPilot v2.5.1 — A simple, private expense tracker and loan manager for your phone.\n\nDownload APK:\n${KASUPILOT_RELEASE_URL}`;

interface ShareAppModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ShareAppModal({ visible, onClose }: ShareAppModalProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const triggerHaptic = (type: 'light' | 'success' = 'light') => {
    if (Platform.OS === 'web') return;
    if (type === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(KASUPILOT_RELEASE_URL);
    triggerHaptic('success');
    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2200);
  };

  const handleShareWhatsApp = async () => {
    triggerHaptic('light');
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(SHARE_INVITE_MESSAGE)}`;
    try {
      const supported = await Linking.canOpenURL(whatsappUrl);
      if (supported) {
        await Linking.openURL(whatsappUrl);
      } else {
        await handleNativeShare();
      }
    } catch {
      await handleNativeShare();
    }
  };

  const handleNativeShare = async () => {
    triggerHaptic('light');
    try {
      await Share.share({
        title: 'KasuPilot v2.5.1 APK',
        message: SHARE_INVITE_MESSAGE,
        url: KASUPILOT_RELEASE_URL,
      });
    } catch {
      Alert.alert('Share failed', 'Link copied to clipboard instead.');
      await handleCopyLink();
    }
  };

  const handleOpenGitHub = async () => {
    triggerHaptic('light');
    try {
      const supported = await Linking.canOpenURL(KASUPILOT_RELEASE_URL);
      if (supported) {
        await Linking.openURL(KASUPILOT_RELEASE_URL);
      } else {
        Alert.alert('Unable to open', 'Please copy the link and open it in your browser.');
      }
    } catch {
      Alert.alert('Error', 'Could not open release page.');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.bgModalOverlay }]}
          onPress={onClose}
        />

        <Animated.View entering={sheetIn}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderHairline,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
            },
          ]}>
          {/* Handle */}
          <View style={styles.dragPillWrap}>
            <View style={[styles.dragPill, { backgroundColor: palette.borderStrong }]} />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={[styles.appIconBadge, { backgroundColor: palette.brandSoft }]}>
                <Share2 color={palette.brandPrimary} size={20} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, { color: palette.textPrimary }]}>
                    Share KasuPilot
                  </Text>
                  <View style={[styles.versionTag, { backgroundColor: palette.incomeSoft }]}>
                    <Text style={[styles.versionTagText, { color: palette.incomePositive }]}>
                      v2.5.1 APK
                    </Text>
                  </View>
                </View>
                <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
                  Invite friends & family to download the app
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.bgSubtle }]}
              hitSlop={10}>
              <X color={palette.textSecondary} size={16} strokeWidth={2} />
            </Pressable>
          </View>

          {/* Copy Link Box */}
          <View
            style={[
              styles.linkCard,
              {
                backgroundColor: palette.bgSubtle,
                borderColor: palette.borderHairline,
              },
            ]}>
            <Text style={[styles.linkLabel, { color: palette.textSecondary }]}>
              Download link
            </Text>
            <View style={styles.linkRow}>
              <Text
                style={[styles.linkUrl, { color: palette.textPrimary }]}
                numberOfLines={1}
                ellipsizeMode="middle">
                {KASUPILOT_RELEASE_URL}
              </Text>
              <Pressable
                onPress={handleCopyLink}
                style={[
                  styles.copyBtn,
                  {
                    backgroundColor: copied ? palette.incomeSoft : palette.bgSurface,
                    borderColor: copied ? palette.incomePositive : palette.borderHairline,
                  },
                ]}>
                {copied ? (
                  <Check color={palette.incomePositive} size={14} strokeWidth={2.4} />
                ) : (
                  <Copy color={palette.brandPrimary} size={14} strokeWidth={2} />
                )}
                <Text
                  style={[
                    styles.copyBtnText,
                    { color: copied ? palette.incomePositive : palette.brandPrimary },
                  ]}>
                  {copied ? 'Copied' : 'Copy'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Actions */}
          <View
            style={[
              styles.actionsGroup,
              {
                backgroundColor: palette.bgSubtle,
                borderColor: palette.borderHairline,
              },
            ]}>
            <Pressable
              onPress={handleShareWhatsApp}
              style={({ pressed }) => [
                styles.actionRow,
                pressed && { opacity: 0.72 },
              ]}>
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: palette.incomeSoft }]}>
                  <MessageCircle color={palette.incomePositive} size={18} strokeWidth={2} />
                </View>
                <View>
                  <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                    Share on WhatsApp
                  </Text>
                  <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                    Send invite message and link
                  </Text>
                </View>
              </View>
              <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

            <Pressable
              onPress={handleNativeShare}
              style={({ pressed }) => [
                styles.actionRow,
                pressed && { opacity: 0.72 },
              ]}>
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: palette.brandSoft }]}>
                  <Share2 color={palette.brandPrimary} size={18} strokeWidth={2} />
                </View>
                <View>
                  <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                    More share options
                  </Text>
                  <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                    Telegram, SMS, Email, Nearby Share
                  </Text>
                </View>
              </View>
              <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

            <Pressable
              onPress={handleOpenGitHub}
              style={({ pressed }) => [
                styles.actionRow,
                pressed && { opacity: 0.72 },
              ]}>
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: palette.bgSurface }]}>
                  <ExternalLink color={palette.textPrimary} size={17} strokeWidth={2} />
                </View>
                <View>
                  <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                    View GitHub release
                  </Text>
                  <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                    See release notes & APK download
                  </Text>
                </View>
              </View>
              <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 16,
  },
  dragPillWrap: {
    alignItems: 'center',
    paddingBottom: 2,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  appIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  versionTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  versionTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  linkLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  linkUrl: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  actionsGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  actionSub: {
    fontSize: 12.5,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
});
