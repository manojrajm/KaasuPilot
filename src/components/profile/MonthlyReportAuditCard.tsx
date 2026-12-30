import React, { useCallback, useEffect, useState } from 'react';
import { Text } from '@/components/ui/Typography';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  HardDriveDownload,
  Share2,
  UploadCloud,
} from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { useAppTheme } from '@/hooks/useAppTheme';
import { excelReportService, MonthlyReportMetadata } from '@/services/excelReportService';

interface MonthlyReportAuditCardProps {
  onOpenInstantBackup: () => void;
  onOpenRestoreBackup?: () => void;
}

export function MonthlyReportAuditCard({
  onOpenInstantBackup,
  onOpenRestoreBackup,
}: MonthlyReportAuditCardProps) {
  const { palette } = useAppTheme();
  const [months, setMonths] = useState<{ year: number; month: number; label: string }[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [previewMeta, setPreviewMeta] = useState<MonthlyReportMetadata | null>(null);

  const loadMonthPreview = useCallback(async (year: number, month: number) => {
    setLoading(true);
    try {
      const { meta } = await excelReportService.buildMonthlyCsvString(year, month);
      setPreviewMeta(meta);
    } catch (e) {
      console.warn('Failed to load month report preview', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    excelReportService.getAvailableReportMonths().then((mList) => {
      if (!active) return;
      setMonths(mList);
      if (mList.length > 0) {
        loadMonthPreview(mList[0].year, mList[0].month);
      }
    });
    return () => {
      active = false;
    };
  }, [loadMonthPreview]);

  const handlePrevMonth = () => {
    if (selectedIndex < months.length - 1) {
      const newIdx = selectedIndex + 1;
      setSelectedIndex(newIdx);
      loadMonthPreview(months[newIdx].year, months[newIdx].month);
    }
  };

  const handleNextMonth = () => {
    if (selectedIndex > 0) {
      const newIdx = selectedIndex - 1;
      setSelectedIndex(newIdx);
      loadMonthPreview(months[newIdx].year, months[newIdx].month);
    }
  };

  const handleDownload = async () => {
    if (!previewMeta) return;
    setLoading(true);
    try {
      const res = await excelReportService.downloadReportToUserStorage(
        previewMeta.year,
        previewMeta.month
      );

      if (res.success) {
        Alert.alert(
          'Saved to Downloads',
          `Your Excel report was saved to ${res.folderName}:\n\n${res.filename}`,
          [
            { text: 'Done' },
            {
              text: 'Share now',
              onPress: () =>
                excelReportService.shareMonthlyReport(previewMeta.year, previewMeta.month),
            },
          ]
        );
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not save report.';
      Alert.alert('Download failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!previewMeta) return;
    setLoading(true);
    try {
      await excelReportService.shareMonthlyReport(previewMeta.year, previewMeta.month);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not share report.';
      Alert.alert('Share failed', message);
    } finally {
      setLoading(false);
    }
  };

  const currentSelection = months[selectedIndex];

  return (
    <View style={styles.sectionBlock}>
      <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
        Reports & backup
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.bgSurface,
            borderColor: palette.borderHairline,
            shadowColor: palette.shadowColor,
          },
        ]}>
        {/* Header + Month Stepper */}
        <View style={styles.topHeader}>
          <View style={styles.titleRow}>
            <View style={[styles.iconBox, { backgroundColor: palette.brandSoft }]}>
              <FileSpreadsheet color={palette.brandPrimary} size={18} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Monthly Excel report
              </Text>
              <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                Export statements and category summary
              </Text>
            </View>
          </View>

          <View style={[styles.stepperRow, { backgroundColor: palette.bgSubtle }]}>
            <Pressable
              onPress={handlePrevMonth}
              disabled={selectedIndex >= months.length - 1}
              hitSlop={8}
              style={[
                styles.stepBtn,
                selectedIndex >= months.length - 1 && styles.disabledBtn,
              ]}>
              <ChevronLeft color={palette.textPrimary} size={16} strokeWidth={2} />
            </Pressable>

            <Text style={[styles.monthLabel, { color: palette.textPrimary }]}>
              {currentSelection ? currentSelection.label : 'Loading...'}
            </Text>

            <Pressable
              onPress={handleNextMonth}
              disabled={selectedIndex <= 0}
              hitSlop={8}
              style={[styles.stepBtn, selectedIndex <= 0 && styles.disabledBtn]}>
              <ChevronRight color={palette.textPrimary} size={16} strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        {/* Preview Summary */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={palette.brandPrimary} />
            <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
              Preparing report…
            </Text>
          </View>
        ) : previewMeta ? (
          <View style={[styles.summaryStrip, { backgroundColor: palette.bgSubtle }]}>
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Spent
              </Text>
              <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
                {formatPaise(previewMeta.totalSpentPaise)}
              </Text>
            </View>

            <View style={[styles.summaryDivider, { backgroundColor: palette.borderHairline }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Income
              </Text>
              <Text style={[styles.summaryValue, { color: palette.incomePositive }]}>
                {formatPaise(previewMeta.totalIncomePaise)}
              </Text>
            </View>

            <View style={[styles.summaryDivider, { backgroundColor: palette.borderHairline }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                Entries
              </Text>
              <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
                {previewMeta.transactionsCount}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Action List Rows */}
        <View style={[styles.actionsList, { borderTopColor: palette.borderHairline }]}>
          <Pressable
            onPress={handleDownload}
            disabled={loading || !previewMeta}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: palette.bgSubtle },
            ]}>
            <View style={styles.actionLeft}>
              <Download color={palette.brandPrimary} size={18} strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                  Download Excel file (.xlsx)
                </Text>
                <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                  Save directly to your Downloads folder
                </Text>
              </View>
            </View>
            <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: palette.borderHairline }]} />

          <Pressable
            onPress={handleShare}
            disabled={loading || !previewMeta}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: palette.bgSubtle },
            ]}>
            <View style={styles.actionLeft}>
              <Share2 color={palette.textPrimary} size={17} strokeWidth={1.9} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                  Share report
                </Text>
                <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                  Send via WhatsApp, Drive, or Email
                </Text>
              </View>
            </View>
            <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: palette.borderHairline }]} />

          <Pressable
            onPress={onOpenInstantBackup}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: palette.bgSubtle },
            ]}>
            <View style={styles.actionLeft}>
              <HardDriveDownload color={palette.textPrimary} size={17} strokeWidth={1.9} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                  Create encrypted backup
                </Text>
                <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                  PIN-protected .kasuvault file
                </Text>
              </View>
            </View>
            <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
          </Pressable>

          {onOpenRestoreBackup ? (
            <>
              <View style={[styles.rowDivider, { backgroundColor: palette.borderHairline }]} />
              <Pressable
                onPress={onOpenRestoreBackup}
                style={({ pressed }) => [
                  styles.actionRow,
                  pressed && { backgroundColor: palette.bgSubtle },
                ]}>
                <View style={styles.actionLeft}>
                  <UploadCloud color={palette.incomePositive} size={17} strokeWidth={1.9} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                      Restore from backup
                    </Text>
                    <Text style={[styles.actionSub, { color: palette.textSecondary }]}>
                      Import data from a .kasuvault file
                    </Text>
                  </View>
                </View>
                <ChevronRight color={palette.textSecondary} size={17} strokeWidth={2} />
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  topHeader: {
    padding: 14,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  cardSub: {
    fontSize: 12.5,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 5,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.35,
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 14,
  },
  loadingText: {
    fontSize: 13,
  },
  summaryStrip: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginBottom: 14,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryDivider: {
    width: 1,
  },
  summaryLabel: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  actionsList: {
    borderTopWidth: StyleSheet.hairlineWidth,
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
    flex: 1,
  },
  actionTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  actionSub: {
    fontSize: 12.5,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 44,
  },
});
