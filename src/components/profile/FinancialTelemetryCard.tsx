import React from 'react';
import { Text } from '@/components/ui/Typography';
import { Pressable, StyleSheet, View } from 'react-native';
import { Calendar, CreditCard, Globe, IndianRupee } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { UserProfile } from '@/domain/profile/types';
import { useAppTheme } from '@/hooks/useAppTheme';

interface FinancialTelemetryCardProps {
  profile: UserProfile;
  salaryAccountName?: string;
  onEdit: () => void;
}

function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function FinancialTelemetryCard({
  profile,
  salaryAccountName,
  onEdit,
}: FinancialTelemetryCardProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
          Salary & budget cycle
        </Text>
        <Pressable onPress={onEdit} hitSlop={10}>
          <Text style={[styles.editText, { color: palette.brandPrimary }]}>Edit</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.groupedCard,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
            shadowColor: palette.shadowColor,
          },
        ]}>
        {/* Row 1: Monthly Salary */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.incomeSoft }]}>
              <IndianRupee color={palette.incomePositive} size={17} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Monthly salary
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Auto-added every cycle
              </Text>
            </View>
          </View>
          <Text style={[styles.incomeValue, { color: palette.incomePositive }]}>
            {formatPaise(profile.monthlyIncomePaise)}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

        {/* Row 2: Salary Cycle Date */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
              <Calendar color={palette.textPrimary} size={17} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Salary credit day
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Monthly cycle start date
              </Text>
            </View>
          </View>
          <View style={[styles.dayBadge, { backgroundColor: palette.bgSubtle }]}>
            <Text style={[styles.dayText, { color: palette.textPrimary }]}>
              {getOrdinal(profile.salaryDayOfMonth)}
            </Text>
          </View>
        </View>

        {/* Row 3: Salary Account */}
        {salaryAccountName ? (
          <>
            <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
                  <CreditCard color={palette.textPrimary} size={17} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                    Credited account
                  </Text>
                  <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                    Primary salary account
                  </Text>
                </View>
              </View>
              <Text style={[styles.rightText, { color: palette.textPrimary }]}>
                {salaryAccountName}
              </Text>
            </View>
          </>
        ) : null}

        <View style={[styles.divider, { backgroundColor: palette.borderHairline }]} />

        {/* Row 4: Currency Format */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBox, { backgroundColor: palette.bgSubtle }]}>
              <Globe color={palette.textPrimary} size={17} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Number format
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                Indian currency style
              </Text>
            </View>
          </View>
          <Text style={[styles.rightText, { color: palette.textSecondary }]}>
            ₹ Lakhs / Crores
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  editText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  groupedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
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
  incomeValue: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dayBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dayText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  rightText: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
});
