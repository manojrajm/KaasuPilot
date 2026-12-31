export type Statement = {
  kind: 'monthly' | 'salary';
  start: string;
  end: string; // Exclusive local date, also the due date
};

export interface ReportSchedule {
  checkedThrough: string;
  salaryDay: number;
  pending: Statement[];
}

export function localDateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
}

export function localDate(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Persist the queue with its cursor. A check never acknowledges an export.
export function scheduleReports(now: Date, day: number, previous?: ReportSchedule): ReportSchedule {
  const today = localDateKey(now);
  const salaryDay = Math.min(31, Math.max(1, Math.trunc(day) || 1));
  const pending = [...(previous?.pending ?? [])];
  const from = previous ? localDate(previous.checkedThrough) : now;
  const month = new Date(from.getFullYear(), from.getMonth(), 1);
  while (month <= now) {
    const year = month.getFullYear();
    const m = month.getMonth();
    for (const dueDay of salaryDay === 1 ? [1] : [1, salaryDay]) {
      const boundary = (index: number) =>
        new Date(year, index, Math.min(dueDay, new Date(year, index + 1, 0).getDate()));
      const end = localDateKey(boundary(m));
      const start = localDateKey(boundary(m - 1));
      const changed = dueDay !== 1 && previous?.salaryDay !== salaryDay;
      // On first setup or a salary-day change, avoid inventing past obligations.
      if (end > today || (previous && !changed ? end <= previous.checkedThrough : end !== today)) continue;
      if (!pending.some(item => item.start === start && item.end === end)) {
        pending.push({ kind: dueDay === 1 ? 'monthly' : 'salary', start, end });
      }
    }
    month.setMonth(m + 1);
  }
  return { checkedThrough: previous && previous.checkedThrough > today ? previous.checkedThrough : today, salaryDay, pending };
}
