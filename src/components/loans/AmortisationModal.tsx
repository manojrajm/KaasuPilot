import { themedStyles } from '@/hooks/useAppTheme';
import { MotionSurface, useSheetDrag } from '@/components/ui/Motion';
import React, { useMemo } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Loan } from '@/domain/types';
import { generateAmortisationSchedule } from '@/domain/loans/amortisation';
import { formatPaise } from '@/domain/money/format';

interface AmortisationModalProps {
  visible: boolean;
  loan: Loan | null;
  onClose: () => void;
}

export function AmortisationModal({
  visible,
  loan,
  onClose,
}: AmortisationModalProps) {
  const styles = useStyles();
  const schedule = useMemo(() => {
    if (!loan) return [];
    return generateAmortisationSchedule(loan);
  }, [loan]);

  const drag = useSheetDrag(onClose);
  if (!visible || !loan) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onShow={drag.prepare}
      onRequestClose={drag.dismiss}>
      <Pressable onPress={drag.dismiss} style={styles.modalOverlay}>
        <MotionSurface
          onPress={(e) => e.stopPropagation()}
          style={[styles.sheetContainer, drag.dragStyle]}>
          {/* Header */}
          <View {...drag.panHandlers} style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Repayment schedule</Text>
              <Text style={styles.headerSubtitle}>
                {loan.name} • {loan.tenureMonths} Months Schedule
              </Text>
            </View>

            <Pressable onPress={drag.dismiss} style={styles.closeBtn} hitSlop={10}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Table Header Row */}
          <View style={styles.tableHeader}>
            <Text style={[styles.thText, styles.colNo]}>#</Text>
            <Text style={[styles.thText, styles.colPrincipal]}>Principal</Text>
            <Text style={[styles.thText, styles.colInterest]}>Interest</Text>
            <Text style={[styles.thText, styles.colBalance]}>Balance</Text>
          </View>

          {/* Schedule List */}
          <ScrollView
            showsVerticalScrollIndicator={true}
            contentContainerStyle={styles.tableBody}>
            {schedule.map((entry) => {
              const isPaid = entry.status === 'paid';
              return (
                <View
                  key={entry.installmentNumber}
                  style={[styles.tableRow, isPaid && styles.tableRowPaid]}>
                  <Text style={[styles.tdText, styles.colNo, isPaid && styles.tdPaid]}>
                    {entry.installmentNumber}
                  </Text>
                  <Text
                    style={[
                      styles.tdText,
                      styles.colPrincipal,
                      isPaid && styles.tdPaid,
                    ]}>
                    {formatPaise(entry.principalComponentPaise)}
                  </Text>
                  <Text
                    style={[
                      styles.tdText,
                      styles.colInterest,
                      styles.tdInterest,
                      isPaid && styles.tdPaid,
                    ]}>
                    {formatPaise(entry.interestComponentPaise)}
                  </Text>
                  <Text
                    style={[
                      styles.tdText,
                      styles.colBalance,
                      styles.tdBalance,
                      isPaid && styles.tdPaid,
                    ]}>
                    {formatPaise(entry.remainingBalancePaise)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer Close */}
          <View style={styles.footerDock}>
            <Pressable onPress={drag.dismiss} style={styles.closeActionBtn}>
              <Text style={styles.closeActionText}>Close</Text>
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
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 560,
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.5,
    borderColor: palette.borderHairline,
    height: '82%',
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: palette.textPrimary,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: palette.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    color: palette.textSecondary,
    fontWeight: '700',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: palette.bgCanvas,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
  },
  thText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: palette.textMuted,
    letterSpacing: 0.8,
  },
  tableBody: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderHairline,
    alignItems: 'center',
  },
  tableRowPaid: {
    opacity: 0.65,
  },
  tdText: {
    fontSize: 12,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  tdPaid: {
    color: palette.textSecondary,
  },
  tdInterest: {
    color: palette.brandPrimary,
  },
  tdBalance: {
    fontWeight: '700',
  },
  colNo: {
    width: 36,
  },
  colPrincipal: {
    flex: 1.2,
  },
  colInterest: {
    flex: 1.1,
  },
  colBalance: {
    flex: 1.4,
    textAlign: 'right',
  },
  footerDock: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  closeActionBtn: {
    backgroundColor: palette.bgSubtle,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.borderHairline,
  },
  closeActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: palette.textPrimary,
    letterSpacing: 0.5,
  },
}));
