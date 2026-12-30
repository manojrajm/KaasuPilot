import { useCallback, useEffect, useReducer, useState } from 'react';
import {
  AnnualTrajectoryResult,
  MonthlyDailyTrajectoryResult,
  trajectoryRepo,
} from '@/data/repositories/trajectoryRepo';
import { transactionRepo } from '@/data/repositories/transactionRepo';

export type TrajectoryGranularity = 'annual' | 'monthly_daily';
export type TrajectoryMode = 'unified' | 'spread' | 'cumulative';
export type TrajectoryLineKey = 'inflow' | 'outflow' | 'cumulative' | null;

export function useAnnualTrajectory(initialYear?: number, initialMonth?: number) {
  const currentYear = initialYear ?? new Date().getFullYear();
  const currentMonth = initialMonth ?? new Date().getMonth() + 1; // 1-12

  const [granularity, setGranularity] = useState<TrajectoryGranularity>('annual');
  const [year, setYear] = useState<number>(currentYear);
  const [selectedMonthNumber, setSelectedMonthNumber] = useState<number>(currentMonth);
  const [timeframe, setTimeframe] = useState<'CY' | 'FY'>('CY');
  const [availableYears, setAvailableYears] = useState<number[]>([currentYear]);
  const [activeMode, setActiveMode] = useState<TrajectoryMode>('unified');
  const [isolatedLine, setIsolatedLine] = useState<TrajectoryLineKey>(null);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null);

  const [annualData, setAnnualData] = useState<AnnualTrajectoryResult | null>(null);
  const [dailyData, setDailyData] = useState<MonthlyDailyTrajectoryResult | null>(null);
  const [failed, setFailed] = useState<string>();

  const dailyYear = timeframe === 'FY' && selectedMonthNumber <= 3 ? year + 1 : year;
  const [revision, refresh] = useReducer((n: number) => n + 1, 0);

  const query = [year, timeframe, selectedMonthNumber, revision].join('/');
  const loading = failed !== query && (annualData?.year !== year || annualData.timeframe !== timeframe ||
    dailyData?.year !== dailyYear || dailyData.monthNumber !== selectedMonthNumber);

  useEffect(() => {
    let active = true;
    let request = 0;
    const loadData = () => {
      const id = ++request;
      Promise.all([
        trajectoryRepo.getAnnualTrajectory(year, timeframe),
        trajectoryRepo.getMonthlyDailyTrajectory(dailyYear, selectedMonthNumber),
        trajectoryRepo.getAvailableYears(),
      ])
        .then(([trajectory, daily, yrs]) => {
          if (!active || id !== request) return;
          setAnnualData(trajectory);
          setDailyData(daily);
          setAvailableYears(yrs);
          setFailed(undefined);
        })
        .catch((e) => {
          console.warn('[useAnnualTrajectory] Load error:', e);
          if (active && id === request) setFailed(query);
        });
    };

    loadData();
    const unsub = transactionRepo.subscribe(() => {
      if (active) loadData();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [year, timeframe, selectedMonthNumber, dailyYear, query]);

  const toggleLineIsolation = useCallback((key: 'inflow' | 'outflow' | 'cumulative') => {
    setIsolatedLine((prev) => (prev === key ? null : key));
  }, []);

  // FY is indexed by its April start year, even when viewing January to March.
  const firstMonth = timeframe === 'FY' ? 4 : 1;
  const goToPrevMonth = () => {
    if (selectedMonthNumber === firstMonth) setYear(y => y - 1);
    setSelectedMonthNumber(selectedMonthNumber === 1 ? 12 : selectedMonthNumber - 1);
  };

  const goToNextMonth = () => {
    const next = selectedMonthNumber % 12 + 1;
    if (next === firstMonth) setYear(y => y + 1);
    setSelectedMonthNumber(next);
  };

  const drillDownToMonth = useCallback((monthNum: number) => {
    setSelectedMonthNumber(monthNum);
    setGranularity('monthly_daily');
  }, []);

  const backToAnnual = useCallback(() => {
    setGranularity('annual');
  }, []);

  return {
    granularity,
    setGranularity,
    year,
    setYear,
    selectedMonthNumber,
    setSelectedMonthNumber,
    goToPrevMonth,
    goToNextMonth,
    drillDownToMonth,
    backToAnnual,
    timeframe,
    setTimeframe,
    availableYears,
    activeMode,
    setActiveMode,
    isolatedLine,
    toggleLineIsolation,
    selectedMonthIndex,
    setSelectedMonthIndex,
    data: annualData,
    annualData,
    dailyData,
    loading,
    dailyYear,
    refresh,
  };
}
