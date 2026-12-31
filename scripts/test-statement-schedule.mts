import assert from 'node:assert/strict';
import { localDate, scheduleReports } from '../src/domain/budget/reportSchedule.ts';
import { buildReportSheets } from '../src/services/excelReportSheets.ts';
import { generateXlsxBinary } from '../src/services/xlsxBuilder.ts';

const payday = scheduleReports(localDate('2026-12-25'), 25);
assert.deepEqual(payday.pending, [{ kind: 'salary', start: '2026-11-25', end: '2026-12-25' }]);
const reopened = scheduleReports(localDate('2026-12-26'), 25, payday);
assert.deepEqual(reopened.pending, payday.pending);
const done = { ...reopened, pending: [] };
assert.deepEqual(scheduleReports(localDate('2026-12-26'), 25, done).pending, []);
const missed = scheduleReports(localDate('2027-01-29'), 25, done);
assert.deepEqual(missed.pending, [
  { kind: 'monthly', start: '2026-12-01', end: '2027-01-01' },
  { kind: 'salary', start: '2026-12-25', end: '2027-01-25' },
]);
assert.equal(scheduleReports(localDate('2027-01-01'), 1).pending.length, 1);
assert.equal(scheduleReports(localDate('2027-01-23'), 25).pending.length, 0);
assert.equal(scheduleReports(localDate('2028-02-29'), 31).pending[0].start, '2028-01-31');
assert.equal(scheduleReports(localDate('2027-03-31'), 31).pending[0].start, '2027-02-28');
const edited = scheduleReports(localDate('2026-12-27'), 29, done);
assert.equal(edited.pending.length, 0);
assert.equal(scheduleReports(localDate('2026-12-31'), 29, edited).pending[0].end, '2026-12-29');
const changedToday = scheduleReports(localDate('2026-12-27'), 27, done);
assert.equal(changedToday.pending.length, 1);
assert.equal(scheduleReports(localDate('2026-12-27'), 27, { ...changedToday, pending: [] }).pending.length, 0);

for (const period of missed.pending) {
  const report = buildReportSheets({
    start: localDate(period.start), end: localDate(period.end), label: period.kind,
    txns: [], accountsMap: new Map(), categoryMap: new Map(),
  });
  assert.equal(report.totalIncomePaise, 0);
  assert.equal(report.totalSpentPaise, 0);
  const bytes = generateXlsxBinary(report.sheets);
  assert.equal(Buffer.from(bytes.subarray(0, 2)).toString(), 'PK');
  assert.ok(Buffer.from(bytes).includes('xl/workbook.xml'));
}
console.log('Statement schedule, catch-up, duplicate prevention and empty XLSX checks passed.');
