import { useCallback, useEffect, useMemo, useState } from 'react';

import { CreateSplitInput, splitRepo } from '@/data/repositories/splitRepo';
import { SplitDebtor, SplitExpense } from '@/domain/types';

export interface OpenDebtorItem {
  debtor: SplitDebtor;
  split: SplitExpense;
  remainingPaise: number;
}

export function useSplits() {
  const [splits, setSplits] = useState<SplitExpense[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    splitRepo
      .listAll()
      .then((items) => {
        setSplits(items);
        setLoading(false);
      })
      .catch((err) => {
        console.warn('[useSplits] Load error:', err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;

    const load = () => {
      splitRepo
        .listAll()
        .then((items) => {
          if (!active) return;
          setSplits(items);
          setLoading(false);
        })
        .catch((err) => {
          console.warn('[useSplits] Load error:', err);
          if (active) setLoading(false);
        });
    };

    load();
    const unsub = splitRepo.subscribe(load);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const openDebtors = useMemo<OpenDebtorItem[]>(() => {
    const items: OpenDebtorItem[] = [];
    for (const s of splits) {
      for (const d of s.debtors) {
        if (d.status !== 'paid') {
          items.push({
            debtor: d,
            split: s,
            remainingPaise: Math.max(0, d.owedPaise - d.settledPaise),
          });
        }
      }
    }
    return items;
  }, [splits]);

  const settledSplits = useMemo(
    () => splits.filter((s) => s.status === 'settled'),
    [splits]
  );

  const totalReceivablePaise = useMemo(
    () => openDebtors.reduce((sum, item) => sum + item.remainingPaise, 0),
    [openDebtors]
  );

  const createSplit = useCallback(async (input: CreateSplitInput) => {
    return splitRepo.createSplitExpense(input);
  }, []);

  const settleDebtor = useCallback(async (debtorId: string, targetAccountId?: string) => {
    return splitRepo.settleDebtor(debtorId, targetAccountId);
  }, []);

  return {
    splits,
    openDebtors,
    settledSplits,
    totalReceivablePaise,
    loading,
    createSplit,
    settleDebtor,
    refresh: reload,
  };
}
