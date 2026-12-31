import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { settingsRepo } from '@/data/repositories/settingsRepo';
import { localDate, localDateKey, scheduleReports, type Statement } from '@/domain/budget/reportSchedule';
import { excelReportService, type MonthlyReportMetadata, periodForMonth } from './excelReportService';

export type PreparedStatement = { statement: Statement; meta: MonthlyReportMetadata };
const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const monthlyAutomationService = {
  async check(now = new Date()): Promise<Statement[]> {
    const [profile, state] = await Promise.all([settingsRepo.get('profile'), settingsRepo.get('monthlyReport')]);
    const previous = state.schedule;
    if (previous?.checkedThrough === localDateKey(now) && previous.salaryDay === profile.salaryDayOfMonth) {
      return previous.pending;
    }
    const schedule = scheduleReports(now, profile.salaryDayOfMonth, previous);
    await settingsRepo.update('monthlyReport', { schedule });
    return schedule.pending;
  },

  async prepare(statement: Statement): Promise<PreparedStatement> {
    const start = localDate(statement.start);
    const end = localDate(statement.end);
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    const year = start.getFullYear();
    const month = start.getMonth() + 1;
    const fmt = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const period = statement.kind === 'monthly' ? periodForMonth(year, month) : {
      start, end,
      label: fmt(start) + ' – ' + fmt(last),
      fileKey: statement.start + '_to_' + localDateKey(last),
    };
    const meta = await excelReportService.exportMonthlyReport(year, month, period);
    return { statement, meta };
  },

  async complete(statement: Statement) {
    const { schedule } = await settingsRepo.get('monthlyReport');
    if (!schedule) throw new Error('Missing statement schedule');
    const pending = schedule.pending.filter(p => p.start !== statement.start || p.end !== statement.end);
    await settingsRepo.update('monthlyReport', { schedule: { ...schedule, pending } });
    return pending;
  },

  // Use the prepared bytes, including the exact salary-cycle boundaries.
  async deliver({ meta }: PreparedStatement, open: boolean) {
    if (!meta.fileUri) throw new Error('Missing workbook');
    if (Platform.OS === 'android' && !open) {
      const bytes = await excelReportService.readFileBase64(meta.fileUri);
      if (await excelReportService.saveToRememberedFolder(bytes, meta.filename)) return 'saved';
      const saf = FileSystem.StorageAccessFramework;
      const permission = await saf.requestDirectoryPermissionsAsync();
      if (!permission.granted) return 'cancelled';
      const uri = await saf.createFileAsync(permission.directoryUri, meta.filename.replace(/\.xlsx$/i, ''), mimeType);
      await FileSystem.writeAsStringAsync(uri, bytes, { encoding: FileSystem.EncodingType.Base64 });
      await settingsRepo.update('monthlyReport', { downloadDirUri: permission.directoryUri }).catch(() => {});
      return 'saved';
    }
    if (!await Sharing.isAvailableAsync()) throw new Error('File sharing unavailable');
    await Sharing.shareAsync(meta.fileUri, {
      dialogTitle: open ? 'Open in a spreadsheet app' : 'Save to Files',
      mimeType, UTI: 'org.openxmlformats.spreadsheetml.sheet',
    });
    // The OS chooser returns void even on cancellation.
    return 'confirm';
  },
};
