import { AmbientArt } from '@/components/ui/AmbientCanvas';
import { MotionSurface, sheetIn } from '@/components/ui/Motion';
import { themedStyles } from '@/hooks/useAppTheme';
import React, { useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ChipGroup, ChipOption } from '@/components/forms/FormFields';
import { toPaise } from '@/domain/money/paise';
import { UserProfile } from '@/domain/profile/types';
import { useAccounts } from '@/hooks/useAccounts';

interface EditProfileModalProps {
  visible: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => void;
}

export function EditProfileModal({
  visible,
  profile,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const styles = useStyles();
  const { accounts } = useAccounts();
  const [name, setName] = useState(profile.name);
  const [incomeStr, setIncomeStr] = useState(
    String(Math.round(profile.monthlyIncomePaise / 100))
  );
  const [salaryDay, setSalaryDay] = useState(String(profile.salaryDayOfMonth));
  const [salaryAccountId, setSalaryAccountId] = useState<string>(
    profile.salaryAccountId ?? accounts[0]?.id ?? ''
  );

  if (!visible) return null;

  const handleSave = () => {
    const finalName = name.trim() || profile.name;
    const finalIncome = toPaise(incomeStr) || profile.monthlyIncomePaise;
    const finalDay = Math.max(1, Math.min(31, parseInt(salaryDay, 10) || 1));

    onSave({
      name: finalName,
      monthlyIncomePaise: finalIncome,
      salaryDayOfMonth: finalDay,
      salaryAccountId: salaryAccountId || null,
    });
    onClose();
  };

  const accountOptions: ChipOption<string>[] = accounts.map((a) => ({
    value: a.id,
    label: a.name,
    color: a.color ?? '#00F0FF',
  }));

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={onClose}>
      <Pressable onPress={onClose} style={styles.modalOverlay}>
        <MotionSurface entering={sheetIn}
          onPress={(e) => e.stopPropagation()}
          style={styles.sheetContainer}>
          <AmbientArt scene="settings" />
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Edit profile</Text>
              <Text style={styles.headerSub}>Updates on-device local state</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.formBody}>
            {/* Field 1: Pilot Name */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Your name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Aravind"
                placeholderTextColor="#65738E"
                style={styles.textInput}
              />
            </View>

            {/* Field 2: Monthly Salary */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Monthly salary (INR)</Text>
              <View style={styles.incomeInputRow}>
                <Text style={styles.rupeePrefix}>₹</Text>
                <TextInput
                  value={incomeStr}
                  onChangeText={setIncomeStr}
                  keyboardType="numeric"
                  placeholder="62,000"
                  placeholderTextColor="#65738E"
                  style={styles.incomeTextInput}
                />
              </View>
            </View>

            {/* Field 3: Salary Credited To Account */}
            {accountOptions.length > 0 ? (
              <ChipGroup
                label="Salary credited to account"
                options={accountOptions}
                selected={salaryAccountId}
                onSelect={setSalaryAccountId}
                scrollable
              />
            ) : null}

            {/* Field 4: Salary Day */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>SALARY DAY OF MONTH (1 - 31)</Text>
              <TextInput
                value={salaryDay}
                onChangeText={setSalaryDay}
                keyboardType="numeric"
                maxLength={2}
                placeholder="1"
                placeholderTextColor="#65738E"
                style={styles.textInput}
              />
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [styles.saveBtn, pressed && styles.btnPressed]}>
              <Text style={styles.saveBtnText}>⚡ SAVE TELEMETRY LOCALLY</Text>
            </Pressable>
          </View>
        </MotionSurface>
      </Pressable>
    </Modal>
  );
}

const useStyles = themedStyles((palette) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: palette.bgModalOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  sheetContainer: {
    overflow: 'hidden',
    width: '100%',
    maxWidth: 400,
    backgroundColor: palette.bgSurface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: palette.brandBorder,
    gap: 16,
    shadowColor: palette.shadowColor,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.1,
    shadowRadius: 28,
    elevation: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: palette.textPrimary,
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 10,
    color: palette.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    color: palette.textSecondary,
    fontWeight: '700',
  },
  formBody: {
    gap: 14,
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: palette.textMuted,
    letterSpacing: 0.8,
  },
  textInput: {
    backgroundColor: palette.bgCanvas,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: palette.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  incomeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bgCanvas,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: palette.borderHairline,
    gap: 6,
  },
  rupeePrefix: {
    fontSize: 18,
    fontWeight: '800',
    color: palette.incomePositive,
  },
  incomeTextInput: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 10,
  },
  saveBtn: {
    backgroundColor: palette.brandPrimary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveBtnText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: palette.textInverse,
    letterSpacing: 0.6,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
}));
