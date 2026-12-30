import { useEffect, useMemo, useState } from 'react';

import { transactionRepo } from '@/data/repositories/transactionRepo';
import { buildMonthHeatmap, HeatmapDayCell } from '@/domain/budget/cashflowHeatmap';
import { Transaction } from '@/domain/types';

export function useCashflowHeatmap(initialYear?: number, initialMonth?: number) {
  const now = new Date();
  const [period, setPeriod] = useState<{ year: number; monthNumber: number }>({
    year: initialYear ?? now.getFullYear(),
    monthNumber: initialMonth ?? now.getMonth() + 1,
  });
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(now.getDate());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const { year, monthNumber } = period;

  useEffect(() => {
    let active = true;

    const loadMonth = () => {
      const monthStr = String(monthNumber).padStart(2, '0');
      const daysInMonth = new Date(year, monthNumber, 0).getDate();
      const startIso = `${year}-${monthStr}-01T00:00:00.000`;
      const endDate = new Date(year, monthNumber, 1, 0, 0, 0, 0);
      const endIso = endDate.toISOString();

      transactionRepo
        .getAll({ startDate: startIso, endDate: endIso })
        .then((txns) => {
          if (!active) return;
          setTransactions(txns);
          setSelectedDayNumber((prev) => Math.min(Math.max(1, prev), daysInMonth));
          setLoading(false);
        })
        .catch((err) => {
          console.warn('[useCashflowHeatmap] Load error:', err);
          if (active) setLoading(false);
        });
    };

    loadMonth();
    const unsub = transactionRepo.subscribe(loadMonth);
    return () => {
      active = false;
      unsub();
    };
  }, [year, monthNumber]);

  const heatmap = useMemo(
    () => buildMonthHeatmap(transactions, year, monthNumber),
    [transactions, year, monthNumber]
  );

  const selectedDay: HeatmapDayCell | undefined = useMemo(
    () => heatmap.days.find((d) => d.dayNumber === selectedDayNumber) ?? heatmap.days[0],
    [heatmap.days, selectedDayNumber]
  );

  const goToPrevMonth = () => {
    setPeriod((prev) =>
      prev.monthNumber === 1
        ? { year: prev.year - 1, monthNumber: 12 }
        : { year: prev.year, monthNumber: prev.monthNumber - 1 }
    );
  };

  const goToNextMonth = () => {
    setPeriod((prev) =>
      prev.monthNumber === 12
        ? { year: prev.year + 1, monthNumber: 1 }
        : { year: prev.year, monthNumber: prev.monthNumber + 1 }
    );
  };

  return {
    year,
    monthNumber,
    heatmap,
    selectedDay,
    selectedDayNumber,
    setSelectedDayNumber,
    goToPrevMonth,
    goToNextMonth,
    loading,
  };
}
