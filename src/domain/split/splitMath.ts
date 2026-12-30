import type { Paise } from '../money/paise';

function formatInrCompact(paise: Paise): string {
  const inr = paise / 100;
  return Number.isInteger(inr) ? `₹${inr.toLocaleString('en-IN')}` : `₹${inr.toFixed(2)}`;
}

export interface EqualSplitBreakdown {
  totalPaidPaise: Paise;
  participantCount: number;
  mySharePaise: Paise;
  friendSharesPaise: Paise[];
  receivablePaise: Paise;
}

/**
 * Splits `totalPaidPaise` equally among `participantCount` people (including the payer).
 * Any sub-rupee rounding remainder is assigned to the payer's share so integer
 * addition is always exact: `mySharePaise + sum(friendSharesPaise) === totalPaidPaise`.
 */
export function splitEquallyPaise(
  totalPaidPaise: Paise,
  participantCount: number
): EqualSplitBreakdown {
  if (!Number.isInteger(totalPaidPaise) || totalPaidPaise <= 0) {
    throw new Error('Total paid must be a positive integer number of paise');
  }
  const safeCount = Math.max(2, Math.floor(participantCount));
  const baseShare = Math.floor(totalPaidPaise / safeCount);
  const remainder = totalPaidPaise - baseShare * safeCount;
  const mySharePaise = baseShare + remainder;
  const friendsCount = safeCount - 1;
  const friendSharesPaise = Array.from({ length: friendsCount }, () => baseShare);
  const receivablePaise = totalPaidPaise - mySharePaise;

  return {
    totalPaidPaise,
    participantCount: safeCount,
    mySharePaise,
    friendSharesPaise,
    receivablePaise,
  };
}

export interface ExactSplitValidation {
  valid: boolean;
  mySharePaise: Paise;
  receivablePaise: Paise;
  reason?: string;
}

/**
 * Validates custom friend shares against `totalPaidPaise`.
 * The payer's own share is `totalPaidPaise - sum(friendShares)`.
 */
export function validateExactSplits(
  totalPaidPaise: Paise,
  friendSharesPaise: Paise[]
): ExactSplitValidation {
  if (totalPaidPaise <= 0) {
    return { valid: false, mySharePaise: 0, receivablePaise: 0, reason: 'Enter a valid amount first.' };
  }
  if (friendSharesPaise.length === 0) {
    return { valid: false, mySharePaise: totalPaidPaise, receivablePaise: 0, reason: 'Add at least 1 friend to split with.' };
  }
  for (const share of friendSharesPaise) {
    if (!Number.isInteger(share) || share <= 0) {
      return { valid: false, mySharePaise: totalPaidPaise, receivablePaise: 0, reason: 'Each friend share must be greater than ₹0.' };
    }
  }
  const receivablePaise = friendSharesPaise.reduce((sum, s) => sum + s, 0);
  if (receivablePaise > totalPaidPaise) {
    return {
      valid: false,
      mySharePaise: 0,
      receivablePaise,
      reason: `Friends' total (${formatInrCompact(receivablePaise)}) exceeds amount paid (${formatInrCompact(totalPaidPaise)}).`,
    };
  }
  return {
    valid: true,
    mySharePaise: totalPaidPaise - receivablePaise,
    receivablePaise,
  };
}

/**
 * Builds a pre-filled WhatsApp / UPI reminder message for a friend's split share.
 */
export function buildSplitReminderMessage(params: {
  friendName: string;
  title: string;
  totalPaidPaise: Paise;
  owedPaise: Paise;
  upiId?: string;
  payerName?: string;
}): string {
  const owedFormatted = formatInrCompact(params.owedPaise);
  const totalFormatted = formatInrCompact(params.totalPaidPaise);
  const amountInr = (params.owedPaise / 100).toFixed(2);

  let text = `Hi ${params.friendName}, your share for *${params.title}* (total ${totalFormatted}) is *${owedFormatted}*.`;
  if (params.upiId?.trim()) {
    const pn = encodeURIComponent(params.payerName?.trim() || 'KasuPilot User');
    const tn = encodeURIComponent(`${params.title} split`);
    const upiUri = `upi://pay?pa=${encodeURIComponent(params.upiId.trim())}&pn=${pn}&am=${amountInr}&cu=INR&tn=${tn}`;
    text += `\n\nPay via UPI:\n${upiUri}`;
  }
  return text;
}

export interface MatchableDebtor {
  debtorId: string;
  friendName: string;
  splitTitle: string;
  remainingPaise: Paise;
  createdAt: string;
}

export interface FifoAllocationItem {
  debtorId: string;
  friendName: string;
  splitTitle: string;
  remainingBeforePaise: Paise;
  appliedPaise: Paise;
  remainingAfterPaise: Paise;
  nextStatus: 'paid' | 'partial' | 'unpaid';
}

export interface FifoAllocationResult {
  allocations: FifoAllocationItem[];
  totalAppliedPaise: Paise;
  unallocatedPaise: Paise;
}

/**
 * Allocates an incoming credit SMS amount across selected pending split debts
 * using FIFO Waterfall order (oldest split cleared first).
 */
export function computeFifoAllocation(
  creditAmountPaise: Paise,
  selectedDebtors: MatchableDebtor[]
): FifoAllocationResult {
  const sorted = [...selectedDebtors].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  let budget = Math.max(0, Math.floor(creditAmountPaise));
  let totalAppliedPaise = 0;

  const allocations: FifoAllocationItem[] = sorted.map((d) => {
    const owed = Math.max(0, d.remainingPaise);
    const applied = Math.min(budget, owed);
    budget -= applied;
    totalAppliedPaise += applied;
    const after = owed - applied;

    const nextStatus: FifoAllocationItem['nextStatus'] =
      applied === 0 ? 'unpaid' : after === 0 ? 'paid' : 'partial';

    return {
      debtorId: d.debtorId,
      friendName: d.friendName,
      splitTitle: d.splitTitle,
      remainingBeforePaise: owed,
      appliedPaise: applied,
      remainingAfterPaise: after,
      nextStatus,
    };
  });

  return {
    allocations,
    totalAppliedPaise,
    unallocatedPaise: budget,
  };
}

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function namesLikelyMatch(senderName: string | undefined, friendName: string): boolean {
  if (!senderName?.trim()) return false;
  const a = normalizeName(senderName);
  const b = normalizeName(friendName);
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

export interface SmartSplitMatchResult {
  kind: 'exact_combo' | 'exact_single' | 'partial_fifo' | 'none';
  matchedFriendName?: string;
  suggestedDebtorIds: string[];
  label?: string;
}

/**
 * Finds the best match for an incoming credit SMS against open split debts:
 * 1. Exact combined total for one friend (e.g. Teashop ₹40 + Lunch ₹120 = ₹160)
 * 2. Exact single debtor match (preferring sender name match)
 * 3. Partial FIFO match when sender name matches a friend who owes more
 */
export function findBestSplitMatch(
  creditAmountPaise: Paise,
  senderName: string | undefined,
  openDebtors: MatchableDebtor[]
): SmartSplitMatchResult {
  if (creditAmountPaise <= 0 || openDebtors.length === 0) {
    return { kind: 'none', suggestedDebtorIds: [] };
  }

  // Group open debtors by normalized friend name
  const byFriend = new Map<string, { displayName: string; items: MatchableDebtor[] }>();
  for (const d of openDebtors) {
    const key = normalizeName(d.friendName) || d.debtorId;
    const entry = byFriend.get(key) ?? { displayName: d.friendName, items: [] };
    entry.items.push(d);
    byFriend.set(key, entry);
  }

  // Priority 1: Exact combined lump-sum match for a single friend
  const comboMatches = Array.from(byFriend.values()).filter((group) => {
    if (group.items.length < 2) return false;
    const sum = group.items.reduce((acc, item) => acc + item.remainingPaise, 0);
    return sum === creditAmountPaise;
  });

  if (comboMatches.length > 0) {
    const bestCombo =
      comboMatches.find((g) => namesLikelyMatch(senderName, g.displayName)) ?? comboMatches[0];
    return {
      kind: 'exact_combo',
      matchedFriendName: bestCombo.displayName,
      suggestedDebtorIds: bestCombo.items.map((i) => i.debtorId),
      label: `${bestCombo.displayName} owes ${formatInrCompact(creditAmountPaise)} across ${bestCombo.items.length} splits`,
    };
  }

  // Priority 2: Exact single debtor match (preferring name match)
  const singleMatches = openDebtors.filter((d) => d.remainingPaise === creditAmountPaise);
  if (singleMatches.length > 0) {
    const bestSingle =
      singleMatches.find((d) => namesLikelyMatch(senderName, d.friendName)) ?? singleMatches[0];
    return {
      kind: 'exact_single',
      matchedFriendName: bestSingle.friendName,
      suggestedDebtorIds: [bestSingle.debtorId],
      label:
        singleMatches.length > 1
          ? `${singleMatches.length} friends owe ${formatInrCompact(creditAmountPaise)}`
          : `${bestSingle.splitTitle} (${bestSingle.friendName})`,
    };
  }

  // Priority 3: Sender name matches a friend with multiple/higher debts (FIFO partial)
  if (senderName?.trim()) {
    const nameGroup = Array.from(byFriend.values()).find((g) =>
      namesLikelyMatch(senderName, g.displayName)
    );
    if (nameGroup) {
      const totalOwed = nameGroup.items.reduce((acc, i) => acc + i.remainingPaise, 0);
      if (totalOwed > creditAmountPaise) {
        return {
          kind: 'partial_fifo',
          matchedFriendName: nameGroup.displayName,
          suggestedDebtorIds: nameGroup.items.map((i) => i.debtorId),
          label: `Partial repayment for ${nameGroup.displayName} (${formatInrCompact(totalOwed)} owed)`,
        };
      }
    }
  }

  return { kind: 'none', suggestedDebtorIds: [] };
}
