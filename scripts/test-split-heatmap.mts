import assert from 'node:assert/strict';

import { buildMonthHeatmap } from '../src/domain/budget/cashflowHeatmap.ts';
import {
  computeFifoAllocation,
  findBestSplitMatch,
  splitEquallyPaise,
  validateExactSplits,
} from '../src/domain/split/splitMath.ts';
import type { Transaction } from '../src/domain/types.ts';

// 1. Test Tea Break ₹90 / 3 exact paise split
const teaSplit = splitEquallyPaise(9000, 3);
assert.equal(teaSplit.mySharePaise, 3000);
assert.deepEqual(teaSplit.friendSharesPaise, [3000, 3000]);
assert.equal(teaSplit.receivablePaise, 6000);

// 2. Test ₹100 / 3 rounding remainder goes to payer (no lost paisa)
const oddSplit = splitEquallyPaise(10000, 3);
assert.equal(oddSplit.mySharePaise, 3334);
assert.deepEqual(oddSplit.friendSharesPaise, [3333, 3333]);
assert.equal(oddSplit.mySharePaise + oddSplit.receivablePaise, 10000);

// 3. Test exact custom splits validation
const okExact = validateExactSplits(9000, [2500, 3500]);
assert.equal(okExact.valid, true);
assert.equal(okExact.mySharePaise, 3000);
assert.equal(okExact.receivablePaise, 6000);

const overExact = validateExactSplits(9000, [5000, 5000]);
assert.equal(overExact.valid, false);

// 4. Test Cashflow Heatmap excludes split_receivable & split_settlement from spend intensity
const sampleTxns: Transaction[] = [
  {
    id: 't1',
    accountId: 'acc_1',
    amountPaise: 3000, // Real ₹30 food share
    direction: 'debit',
    categoryId: 'cat_food',
    merchant: 'Chai Point',
    txnDate: '2026-11-02T11:00:00.000Z',
    source: 'manual',
    status: 'confirmed',
    entryKind: 'standard',
  },
  {
    id: 't2',
    accountId: 'acc_1',
    amountPaise: 6000, // Friends' ₹60 split receivable (excluded from spend heat!)
    direction: 'debit',
    categoryId: 'cat_food',
    merchant: 'Split: Chai Point',
    txnDate: '2026-11-02T11:00:00.000Z',
    source: 'manual',
    status: 'confirmed',
    entryKind: 'split_receivable',
  },
  {
    id: 't3',
    accountId: 'acc_1',
    amountPaise: 3000, // Friend settled ₹30 (excluded from income!)
    direction: 'credit',
    categoryId: 'cat_income_other',
    merchant: 'Repayment from Manoj',
    txnDate: '2026-11-03T14:00:00.000Z',
    source: 'manual',
    status: 'confirmed',
    entryKind: 'split_settlement',
  },
  {
    id: 't4',
    accountId: 'acc_1',
    amountPaise: 150000, // ₹1,500 peak shopping
    direction: 'debit',
    categoryId: 'cat_shopping',
    merchant: 'Reliance',
    txnDate: '2026-11-05T18:00:00.000Z',
    source: 'manual',
    status: 'confirmed',
    entryKind: 'standard',
  },
];

const refNow = new Date(2026, 10, 5, 20, 0, 0); // Nov 5, 2026
const heatmap = buildMonthHeatmap(sampleTxns, 2026, 11, refNow);

assert.equal(heatmap.totalOutflowPaise, 153000); // ₹1,530 (NOT ₹1,590)
assert.equal(heatmap.totalInflowPaise, 0); // 0% fake income from Manoj's ₹30 repayment
assert.equal(heatmap.days[0].intensity, 'zero'); // Nov 1 = zero spend
assert.equal(heatmap.days[1].outflowPaise, 3000); // Nov 2 = ₹30 real spend
assert.equal(heatmap.days[2].intensity, 'zero'); // Nov 3 = zero spend (only repayment)
assert.equal(heatmap.days[3].intensity, 'zero'); // Nov 4 = zero spend
assert.equal(heatmap.days[4].intensity, 'high'); // Nov 5 = high spend
assert.equal(heatmap.days[5].intensity, 'future'); // Nov 6 = future
assert.equal(heatmap.streaks.totalZeroSpendDays, 3); // Nov 1, 3, 4
assert.equal(heatmap.streaks.longestStreak, 2); // Nov 3-4

// 5. Test Multi-Split Smart Repayment Matcher & FIFO Waterfall Allocation
const openDebtors = [
  {
    debtorId: 'd_tea_arun',
    friendName: 'Arun',
    splitTitle: 'Teashop',
    remainingPaise: 4000, // ₹40
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    debtorId: 'd_lunch_arun',
    friendName: 'Arun',
    splitTitle: 'Lunch',
    remainingPaise: 12000, // ₹120
    createdAt: '2026-11-02T13:00:00.000Z',
  },
  {
    debtorId: 'd_tea_bala',
    friendName: 'Bala',
    splitTitle: 'Teashop',
    remainingPaise: 4000, // ₹40
    createdAt: '2026-11-01T10:00:00.000Z',
  },
];

// 5a. Exact combined lump-sum match (Arun: Teashop ₹40 + Lunch ₹120 = ₹160)
const comboMatch = findBestSplitMatch(16000, 'ARUN KUMAR', openDebtors);
assert.equal(comboMatch.kind, 'exact_combo');
assert.equal(comboMatch.matchedFriendName, 'Arun');
assert.deepEqual(comboMatch.suggestedDebtorIds, ['d_tea_arun', 'd_lunch_arun']);

// 5b. Exact single match prioritizes sender name (Bala ₹40)
const singleMatch = findBestSplitMatch(4000, 'UPI-BALA', openDebtors);
assert.equal(singleMatch.kind, 'exact_single');
assert.equal(singleMatch.matchedFriendName, 'Bala');
assert.deepEqual(singleMatch.suggestedDebtorIds, ['d_tea_bala']);

// 5c. Partial FIFO allocation (₹100 against Teashop ₹40 + Lunch ₹120)
const partialFifo = computeFifoAllocation(10000, [openDebtors[1], openDebtors[0]]); // intentionally reversed order
assert.equal(partialFifo.totalAppliedPaise, 10000);
assert.equal(partialFifo.unallocatedPaise, 0);
assert.equal(partialFifo.allocations[0].debtorId, 'd_tea_arun');
assert.equal(partialFifo.allocations[0].appliedPaise, 4000);
assert.equal(partialFifo.allocations[0].nextStatus, 'paid');
assert.equal(partialFifo.allocations[1].debtorId, 'd_lunch_arun');
assert.equal(partialFifo.allocations[1].appliedPaise, 6000);
assert.equal(partialFifo.allocations[1].remainingAfterPaise, 6000);
assert.equal(partialFifo.allocations[1].nextStatus, 'partial');

// 5d. Overpayment remainder (₹200 against ₹160 owed -> ₹40 unallocated)
const overFifo = computeFifoAllocation(20000, [openDebtors[0], openDebtors[1]]);
assert.equal(overFifo.totalAppliedPaise, 16000);
assert.equal(overFifo.unallocatedPaise, 4000);

console.log('✅ Split Math, Multi-Split FIFO Matcher & Cashflow Heatmap unit tests passed!');
