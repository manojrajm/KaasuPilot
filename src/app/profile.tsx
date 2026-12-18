import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Palette,
  Plus,
  Sparkles,
  Tags,
  Vibrate,
} from 'lucide-react-native';

import { BankCard } from '@/components/cards/BankCard';
import { cardPropsFromAccount } from '@/components/cards/cardProps';
import { CategoryStudioModal } from '@/components/category/CategoryStudioModal';
import { ColdVaultModal } from '@/components/profile/ColdVaultModal';
import { DeveloperCreditCard } from '@/components/profile/DeveloperCreditCard';
import { DeveloperDossierModal } from '@/components/profile/DeveloperDossierModal';
import { EditProfileModal } from '@/components/profile/EditProfileModal';
import { FinancialTelemetryCard } from '@/components/profile/FinancialTelemetryCard';
import { MonthlyReportAuditCard } from '@/components/profile/MonthlyReportAuditCard';
import { NotificationSettingsModal } from '@/components/profile/NotificationSettingsModal';
import { PilotIdentityCard } from '@/components/profile/PilotIdentityCard';
import { SecurityVaultCard } from '@/components/profile/SecurityVaultCard';
import { ShareAppButton } from '@/components/profile/ShareAppButton';
import { ShareAppModal } from '@/components/profile/ShareAppModal';
import { useAppLock } from '@/components/security/LockProvider';
import { TeslaHudModal } from '@/components/ui/TeslaHudModal';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ThemePreference } from '@/domain/profile/types';
import { useAccounts } from '@/hooks/useAccounts';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCategories } from '@/hooks/useCategories';
import { useProfile } from '@/hooks/useProfile';
import { profilePhotoService } from '@/services/profilePhoto';

export default function ProfileScreen() {
  const router = useRouter();
  const safeAreaInsets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const { setupPin } = useAppLock();
  const { byId: accountsById } = useAccounts();
  const { expenseCategories, incomeCategories } = useCategories();

  const {
    profile,
    security,
    experience,
    cards,
    updateProfile,
    toggleBiometric,
    togglePrivacyCurtain,
    setAutoLockDuration,
    toggleHaptics,
    toggleVideoReactions,
    toggleThreeVault,
    setThemeMode,
  } = useProfile();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showCategoryStudio, setShowCategoryStudio] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showDeveloperModal, setShowDeveloperModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [vaultModal, setVaultModal] = useState<{
    visible: boolean;
    mode: 'export' | 'restore';
  }>({
    visible: false,
    mode: 'export',
  });
  const [hudModal, setHudModal] = useState<{
    visible: boolean;
    title: string;
    subtitle?: string;
    icon?: string;
    badge?: string;
    accentColor?: string;
  }>({
    visible: false,
    title: '',
  });

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(12));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handlePressAvatar = () => {
    Alert.alert('Profile photo', 'Choose how to update your photo', [
      {
        text: 'Choose from gallery',
        onPress: async () => {
          await profilePhotoService.pickFromGallery();
        },
      },
      {
        text: 'Take photo',
        onPress: async () => {
          await profilePhotoService.takePhoto();
        },
      },
      ...(profile.photoUri
        ? [
            {
              text: 'Remove photo',
              style: 'destructive' as const,
              onPress: async () => {
                await profilePhotoService.removePhoto();
              },
            },
          ]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const salaryAccount = profile.salaryAccountId ? accountsById[profile.salaryAccountId] : undefined;
  const activeThemePref: ThemePreference = experience.themeMode ?? 'system';

  return (
    <View style={[styles.screenContainer, { backgroundColor: palette.bgCanvas }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(safeAreaInsets.top, Spacing.three),
            paddingBottom: safeAreaInsets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
        bounces={true}>
        <Animated.View
          style={[
            styles.contentWrapper,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}>
          {/* 1. Header */}
          <View style={styles.headerBar}>
            <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
              Profile
            </Text>

            <Pressable
              onPress={() => router.push('/')}
              style={[
                styles.homeBackBtn,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
              ]}
              hitSlop={8}>
              <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
              <Text style={[styles.homeBackText, { color: palette.textPrimary }]}>
                Home
              </Text>
            </Pressable>
          </View>

          {/* 2. Personal Profile Card */}
          <PilotIdentityCard
            profile={profile}
            onEdit={() => setShowEditModal(true)}
            onPressAvatar={handlePressAvatar}
          />

          {/* 3. Connected Cards Carousel */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                Accounts & cards
              </Text>
              <Pressable onPress={() => router.push('/cards/index')} hitSlop={8}>
                <Text style={[styles.manageCardsText, { color: palette.brandPrimary }]}>
                  Manage ({cards.length}) ›
                </Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalCardsScroll}>
              {cards.map((c) => (
                <View key={c.id} style={styles.cardWrapper}>
                  <BankCard
                    {...cardPropsFromAccount(c)}
                    width={272}
                    onPress={() => router.push({ pathname: '/cards/[id]', params: { id: c.id } })}
                  />
                </View>
              ))}

              <Pressable
                onPress={() => router.push('/cards/new')}
                style={[
                  styles.addCardTile,
                  {
                    borderColor: palette.brandBorder,
                    backgroundColor: palette.brandSoft,
                  },
                ]}>
                <Plus color={palette.brandPrimary} size={24} strokeWidth={2.2} />
                <Text style={[styles.addCardText, { color: palette.brandPrimary }]}>
                  Add card
                </Text>
                <Text style={[styles.addCardSub, { color: palette.textSecondary }]}>
                  Debit or Credit
                </Text>
              </Pressable>
            </ScrollView>
          </View>

          {/* 4. Salary & Cycle */}
          <FinancialTelemetryCard
            profile={profile}
            salaryAccountName={salaryAccount?.name}
            onEdit={() => setShowEditModal(true)}
          />

          {/* 5. Categories */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              Spending categories
            </Text>

            <Pressable
              onPress={() => setShowCategoryStudio(true)}
              style={({ pressed }) => [
                styles.singleActionCard,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
                pressed && { backgroundColor: palette.bgSubtle },
              ]}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: palette.brandSoft }]}>
                  <Tags color={palette.brandPrimary} size={17} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                    Customize categories
                  </Text>
                  <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                    {expenseCategories.length} expense • {incomeCategories.length} income
                  </Text>
                </View>
              </View>
              <ChevronRight color={palette.textSecondary} size={18} strokeWidth={2} />
            </Pressable>
          </View>

          {/* 6. Privacy & Security */}
          <SecurityVaultCard
            security={security}
            onToggleBiometric={() => toggleBiometric(setupPin)}
            onTogglePrivacyCurtain={togglePrivacyCurtain}
            onSetAutoLock={setAutoLockDuration}
            onOpenNotifications={() => setShowNotificationModal(true)}
          />

          {/* 7. Appearance & Preferences */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              Appearance & preferences
            </Text>

            <View
              style={[
                styles.groupedCard,
                {
                  backgroundColor: palette.bgSurface,
                  borderColor: palette.borderHairline,
                },
              ]}>
              {/* Theme Selector */}
              <View style={styles.colRow}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
                    <Palette color={palette.textPrimary} size={17} strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                      App theme
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                      Warm daylight or quiet dark mode
                    </Text>
                  </View>
                </View>

                <View style={[styles.themeBar, { backgroundColor: palette.bgSubtle }]}>
                  {(
                    [
                      { key: 'system', label: 'Auto' },
                      { key: 'light', label: 'Light' },
                      { key: 'dark', label: 'Dark' },
                    ] as { key: ThemePreference; label: string }[]
                  ).map((opt) => {
                    const isSelected = activeThemePref === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => setThemeMode(opt.key)}
                        style={[
                          styles.themePill,
                          isSelected && { backgroundColor: palette.bgSurface },
                        ]}>
                        <Text
                          style={[
                            styles.themePillText,
                            { color: isSelected ? palette.textPrimary : palette.textSecondary },
                            isSelected && styles.themePillTextActive,
                          ]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

              {/* Haptics */}
              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
                    <Vibrate color={palette.textPrimary} size={17} strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                      Haptic touch feedback
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                      Subtle vibration on taps and saves
                    </Text>
                  </View>
                </View>
                <Switch
                  value={experience.hapticsEnabled}
                  onValueChange={toggleHaptics}
                  trackColor={{ false: palette.bgSubtle, true: palette.brandBorder }}
                  thumbColor={experience.hapticsEnabled ? palette.brandPrimary : palette.textMuted}
                />
              </View>

              <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

              {/* Video Reactions */}
              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
                    <Film color={palette.textPrimary} size={17} strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                      Celebration animations
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                      Short clips when saving income or expenses
                    </Text>
                  </View>
                </View>
                <Switch
                  value={experience.videoReactionsEnabled}
                  onValueChange={toggleVideoReactions}
                  trackColor={{ false: palette.bgSubtle, true: palette.brandBorder }}
                  thumbColor={
                    experience.videoReactionsEnabled ? palette.brandPrimary : palette.textMuted
                  }
                />
              </View>

              <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

              {/* 3D Effect */}
              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
                    <Sparkles color={palette.textPrimary} size={17} strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                      3D visual effects
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                      Interactive particle graphics
                    </Text>
                  </View>
                </View>
                <Switch
                  value={experience.threeVaultEnabled}
                  onValueChange={toggleThreeVault}
                  trackColor={{ false: palette.bgSubtle, true: palette.brandBorder }}
                  thumbColor={
                    experience.threeVaultEnabled ? palette.brandPrimary : palette.textMuted
                  }
                />
              </View>
            </View>
          </View>

          {/* 8. Reports & Backup */}
          <MonthlyReportAuditCard
            onOpenInstantBackup={() => setVaultModal({ visible: true, mode: 'export' })}
            onOpenRestoreBackup={() => setVaultModal({ visible: true, mode: 'restore' })}
          />

          {/* 9. Share & About */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              About
            </Text>
            <View style={{ gap: 8 }}>
              <ShareAppButton onPress={() => setShowShareModal(true)} />
              <DeveloperCreditCard
                developerName="Manoj Raj"
                role="App creator"
                onPress={() => setShowDeveloperModal(true)}
              />
            </View>
          </View>

          {/* Clean Footer */}
          <View style={styles.footerSeal}>
            <Text style={[styles.footerVersion, { color: palette.textSecondary }]}>
              KasuPilot v2.5.1
            </Text>
            <Text style={[styles.footerSub, { color: palette.textMuted }]}>
              Stored privately on your device
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      <EditProfileModal
        visible={showEditModal}
        profile={profile}
        onClose={() => setShowEditModal(false)}
        onSave={(patch) => {
          updateProfile(patch);
          setHudModal({
            visible: true,
            title: 'Profile updated',
            subtitle: 'Your changes have been saved to this device.',
            icon: '✓',
            badge: 'Saved',
            accentColor: palette.incomePositive,
          });
        }}
      />

      <TeslaHudModal
        visible={hudModal.visible}
        title={hudModal.title}
        subtitle={hudModal.subtitle}
        icon={hudModal.icon}
        badge={hudModal.badge}
        accentColor={hudModal.accentColor}
        onClose={() => setHudModal((prev) => ({ ...prev, visible: false }))}
      />

      <ColdVaultModal
        visible={vaultModal.visible}
        initialMode={vaultModal.mode}
        onClose={() => setVaultModal((prev) => ({ ...prev, visible: false }))}
        onRestoreSuccess={(summary) => {
          setHudModal({
            visible: true,
            title: 'Backup restored',
            subtitle: summary,
            icon: '✓',
            badge: 'Restored',
            accentColor: palette.incomePositive,
          });
        }}
      />

      <NotificationSettingsModal
        visible={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
      />

      <DeveloperDossierModal
        visible={showDeveloperModal}
        onClose={() => setShowDeveloperModal(false)}
      />

      <CategoryStudioModal
        visible={showCategoryStudio}
        onClose={() => setShowCategoryStudio(false)}
      />

      <ShareAppModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 16,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  homeBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  homeBackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardSection: {
    gap: 10,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  manageCardsText: {
    fontSize: 13,
    fontWeight: '600',
  },
  horizontalCardsScroll: {
    paddingVertical: 2,
    gap: 12,
    alignItems: 'center',
  },
  cardWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  addCardTile: {
    width: 136,
    height: 272 / 1.586,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 8,
  },
  addCardText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  addCardSub: {
    fontSize: 11.5,
  },
  singleActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  groupedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  colRow: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12.5,
  },
  themeBar: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  themePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  themePillText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  themePillTextActive: {
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
  footerSeal: {
    alignItems: 'center',
    paddingVertical: 14,
    gap: 3,
  },
  footerVersion: {
    fontSize: 13,
    fontWeight: '600',
  },
  footerSub: {
    fontSize: 12,
  },
});
