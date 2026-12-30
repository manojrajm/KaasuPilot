import type { Paise } from '../money/paise';
import type { Transaction } from '../types';

export type HeatmapIntensityTier = 'zero' | 'low' | 'moderate' | 'high' | 'future';

export interface HeatmapDayCell {
  dayNumber: number;
  dateKey: string; // YYYY-MM-DD
  weekdayIndex: number; // 0 (Mon) .. 6 (Sun)
  inflowPaise: Paise;
  outflowPaise: Paise;
  netPaise: Paise;
  transactionCount: number;
  intensity: HeatmapIntensityTier;
  isToday: boolean;
  isFuture: boolean;
  transactions: Transaction[];
}

export interface ZeroSpendStreakSummary {
  totalZeroSpendDays: number;
  currentStreak: number;
  longestStreak: number;
}

export interface MonthHeatmapResult {
  year: number;
  monthNumber: number; // 1-12
  monthLabel: string;
  totalDays: number;
  leadingEmptyCells: number; // Mon=0 .. Sun=6 alignment
  avgActiveSpendPaise: Paise;
  totalInflowPaise: Paise;
  totalOutflowPaise: Paise;
  days: HeatmapDayCell[];
  streaks: ZeroSpendStreakSummary;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Pure domain builder for a Fold-style monthly Cashflow Calendar Heatmap.
 * Only `standard` confirmed transactions count toward spending intensity so
 * split receivables and friend repayments do not distort spend heat.
 */
export function buildMonthHeatmap(
  transactions: Transaction[],
  year: number,
  monthNumber: number, // 1-12
  referenceNow: Date = new Date()
): MonthHeatmapResult {
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  // Convert JS getDay() (Sun=0..Sat=6) into Monday-first index (Mon=0..Sun=6)
  const firstJsDay = new Date(year, monthNumber - 1, 1).getDay();
  const leadingEmptyCells = firstJsDay === 0 ? 6 : firstJsDay - 1;

  const todayStart = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate()
  ).getTime();

  const monthStr = String(monthNumber).padStart(2, '0');
  const dayBuckets = new Map<
    number,
    { inflow: number; outflow: number; txns: Transaction[] }
  >();

  for (const tx of transactions) {
    if (tx.status !== 'confirmed') continue;
    const d = new Date(tx.txnDate);
    if (d.getFullYear() !== year || d.getMonth() + 1 !== monthNumber) continue;

    const dayNum = d.getDate();
    const bucket = dayBuckets.get(dayNum) ?? { inflow: 0, outflow: 0, txns: [] };
    bucket.txns.push(tx);

    // Only standard ledger entries affect spending/income intensity heat
    const kind = tx.entryKind ?? 'standard';
    if (kind === 'standard') {
      if (tx.direction === 'credit') {
        bucket.inflow += tx.amountPaise;
      } else {
        bucket.outflow += tx.amountPaise;
      }
    }

    dayBuckets.set(dayNum, bucket);
  }

  // Compute average active-day outflow for adaptive intensity normalization
  let activeSpendDays = 0;
  let totalOutflowPaise = 0;
  let totalInflowPaise = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const b = dayBuckets.get(day);
    if (!b) continue;
    totalOutflowPaise += b.outflow;
    totalInflowPaise += b.inflow;
    if (b.outflow > 0) activeSpendDays++;
  }

  const avgActiveSpendPaise =
    activeSpendDays > 0 ? Math.round(totalOutflowPaise / activeSpendDays) : 0;

  const days: HeatmapDayCell[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const cellTime = new Date(year, monthNumber - 1, day).getTime();
    const isToday = cellTime === todayStart;
    const isFuture = cellTime > todayStart;

    const bucket = dayBuckets.get(day) ?? { inflow: 0, outflow: 0, txns: [] };
    const jsDay = new Date(year, monthNumber - 1, day).getDay();
    const weekdayIndex = jsDay === 0 ? 6 : jsDay - 1;

    let intensity: HeatmapIntensityTier;
    if (isFuture && bucket.txns.length === 0) {
      intensity = 'future';
    } else if (bucket.outflow === 0) {
      intensity = 'zero';
    } else if (avgActiveSpendPaise === 0 || bucket.outflow <= avgActiveSpendPaise * 0.6) {
      intensity = 'low';
    } else if (bucket.outflow <= avgActiveSpendPaise * 1.5) {
      intensity = 'moderate';
    } else {
      intensity = 'high';
    }

    days.push({
      dayNumber: day,
      dateKey: `${year}-${monthStr}-${String(day).padStart(2, '0')}`,
      weekdayIndex,
      inflowPaise: bucket.inflow,
      outflowPaise: bucket.outflow,
      netPaise: bucket.inflow - bucket.outflow,
      transactionCount: bucket.txns.length,
      intensity,
      isToday,
      isFuture,
      transactions: bucket.txns.sort(
        (a, b) => new Date(b.txnDate).getTime() - new Date(a.txnDate).getTime()
      ),
    });
  }

  const streaks = computeZeroSpendStreaks(days);

  return {
    year,
    monthNumber,
    monthLabel: `${MONTH_NAMES[monthNumber - 1]} ${year}`,
    totalDays: daysInMonth,
    leadingEmptyCells,
    avgActiveSpendPaise,
    totalInflowPaise,
    totalOutflowPaise,
    days,
    streaks,
  };
}

export function computeZeroSpendStreaks(days: HeatmapDayCell[]): ZeroSpendStreakSummary {
  let totalZeroSpendDays = 0;
  let longestStreak = 0;
  let running = 0;

  const eligibleDays = days.filter((d) => !d.isFuture);
  for (const d of eligibleDays) {
    if (d.outflowPaise === 0) {
      totalZeroSpendDays++;
      running++;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 0;
    }
  }

  // Current streak counts backwards from the latest eligible day (ignoring today if user hasn't spent yet today? Count today if 0!)
  let currentStreak = 0;
  for (let i = eligibleDays.length - 1; i >= 0; i--) {
    if (eligibleDays[i].outflowPaise === 0) {
      currentStreak++;
    } else {
      break;
    }
  }

  return {
    totalZeroSpendDays,
    currentStreak,
    longestStreak,
  };
}
