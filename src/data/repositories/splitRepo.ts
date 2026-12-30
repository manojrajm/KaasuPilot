import { getDb } from '@/data/db/client';
import { transactionRepo } from '@/data/repositories/transactionRepo';
import { Paise } from '@/domain/money/paise';
import {
  SplitDebtor,
  SplitExpense,
  SplitExpenseStatus,
  SplitMode,
} from '@/domain/types';
import { createId } from '@/utils/id';

interface SplitExpenseRow {
  id: string;
  self_txn_id: string | null;
  receivable_txn_id: string | null;
  account_id: string;
  title: string;
  total_paid_paise: number;
  my_share_paise: number;
  receivable_paise: number;
  split_mode: SplitMode;
  status: SplitExpenseStatus;
  created_at: string;
  updated_at: string;
}

interface SplitDebtorRow {
  id: string;
  split_expense_id: string;
  friend_name: string;
  friend_phone: string | null;
  owed_paise: number;
  settled_paise: number;
  status: SplitDebtor['status'];
  settlement_txn_id: string | null;
  settled_at: string | null;
  created_at: string;
}

const listeners: Set<() => void> = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function rowToDebtor(row: SplitDebtorRow): SplitDebtor {
  return {
    id: row.id,
    splitExpenseId: row.split_expense_id,
    friendName: row.friend_name,
    friendPhone: row.friend_phone ?? undefined,
    owedPaise: row.owed_paise,
    settledPaise: row.settled_paise,
    status: row.status,
    settlementTxnId: row.settlement_txn_id ?? undefined,
    settledAt: row.settled_at ?? undefined,
    createdAt: row.created_at,
  };
}

export interface CreateSplitInput {
  accountId: string;
  categoryId: string;
  title: string;
  note?: string;
  txnDate?: string;
  totalPaidPaise: Paise;
  mySharePaise: Paise;
  splitMode: SplitMode;
  taxTag?: '80C' | '80D' | 'HRA' | null;
  friends: { name: string; phone?: string; owedPaise: Paise }[];
}

export interface ConvertTxnToSplitInput {
  transactionId: string;
  accountId?: string;
  categoryId?: string;
  title?: string;
  mySharePaise: Paise;
  splitMode: SplitMode;
  friends: { name: string; phone?: string; owedPaise: Paise }[];
}

export interface LinkCreditAllocationsInput {
  creditTxnId: string;
  allocations: { debtorId: string; appliedPaise: Paise }[];
}

export const splitRepo = {
  subscribe(callback: () => void) {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  },

  /**
   * Atomically creates a split group expense:
   * 1. `standard` debit for the user's true share (`mySharePaise`), if > 0
   * 2. `split_receivable` debit for friends' shares (`receivablePaise`) so bank balance drops by full `totalPaidPaise`
   *    without inflating monthly spending budgets or food charts.
   * 3. `split_expenses` + `split_debtors` ledger rows.
   */
  async createSplitExpense(input: CreateSplitInput): Promise<SplitExpense> {
    const receivablePaise = input.friends.reduce((sum, f) => sum + f.owedPaise, 0);
    if (receivablePaise <= 0 || input.friends.length === 0) {
      throw new Error('At least one friend share greater than ₹0 is required');
    }
    if (input.mySharePaise + receivablePaise !== input.totalPaidPaise) {
      throw new Error('Split shares do not add up to total paid amount');
    }

    const db = await getDb();
    const now = new Date().toISOString();
    const txnDate = input.txnDate ?? now;
    const splitId = createId('split');
    const selfTxnId = input.mySharePaise > 0 ? createId('tx') : null;
    const receivableTxnId = createId('tx');

    const totalParticipants = input.friends.length + (input.mySharePaise > 0 ? 1 : 0);
    const friendNamesLabel = input.friends.map((f) => f.name).join(', ');
    const selfNote = input.note?.trim()
      ? `${input.note.trim()} (Split ${totalParticipants} ways)`
      : `Split ${totalParticipants} ways • Friends owe ₹${(receivablePaise / 100).toFixed(0)}`;

    const debtors: SplitDebtor[] = input.friends.map((f) => ({
      id: createId('debtor'),
      splitExpenseId: splitId,
      friendName: f.name.trim() || 'Friend',
      friendPhone: f.phone?.trim() || undefined,
      owedPaise: f.owedPaise,
      settledPaise: 0,
      status: 'unpaid',
      createdAt: now,
    }));

    await db.withTransactionAsync(async () => {
      if (selfTxnId && input.mySharePaise > 0) {
        await db.runAsync(
          `INSERT INTO transactions
             (id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind, tax_tag, created_at, updated_at)
           VALUES (?, ?, ?, 'debit', ?, ?, ?, ?, 'manual', 'confirmed', 'standard', ?, ?, ?)`,
          selfTxnId,
          input.accountId,
          input.mySharePaise,
          input.categoryId,
          input.title,
          selfNote,
          txnDate,
          input.taxTag ?? null,
          now,
          now
        );
      }

      await db.runAsync(
        `INSERT INTO transactions
           (id, account_id, amount_paise, direction, category_id, merchant, note,
            txn_date, source, status, entry_kind, tax_tag, created_at, updated_at)
         VALUES (?, ?, ?, 'debit', ?, ?, ?, ?, 'manual', 'confirmed', 'split_receivable', NULL, ?, ?)`,
        receivableTxnId,
        input.accountId,
        receivablePaise,
        input.categoryId,
        `Split: ${input.title}`,
        `Lent to ${friendNamesLabel}`,
        txnDate,
        now,
        now
      );

      await db.runAsync(
        `INSERT INTO split_expenses
           (id, self_txn_id, receivable_txn_id, account_id, title, total_paid_paise,
            my_share_paise, receivable_paise, split_mode, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
        splitId,
        selfTxnId,
        receivableTxnId,
        input.accountId,
        input.title,
        input.totalPaidPaise,
        input.mySharePaise,
        receivablePaise,
        input.splitMode,
        now,
        now
      );

      for (const d of debtors) {
        await db.runAsync(
          `INSERT INTO split_debtors
             (id, split_expense_id, friend_name, friend_phone, owed_paise, settled_paise,
              status, created_at)
           VALUES (?, ?, ?, ?, ?, 0, 'unpaid', ?)`,
          d.id,
          d.splitExpenseId,
          d.friendName,
          d.friendPhone ?? null,
          d.owedPaise,
          now
        );
      }
    });

    transactionRepo.notifyChanged();
    notifyListeners();

    return {
      id: splitId,
      selfTxnId: selfTxnId ?? '',
      receivableTxnId,
      accountId: input.accountId,
      title: input.title,
      totalPaidPaise: input.totalPaidPaise,
      mySharePaise: input.mySharePaise,
      receivablePaise,
      splitMode: input.splitMode,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      debtors,
    };
  },

  async listAll(): Promise<SplitExpense[]> {
    const db = await getDb();
    const [expenseRows, debtorRows] = await Promise.all([
      db.getAllAsync<SplitExpenseRow>(
        'SELECT * FROM split_expenses ORDER BY created_at DESC'
      ),
      db.getAllAsync<SplitDebtorRow>(
        'SELECT * FROM split_debtors ORDER BY created_at ASC'
      ),
    ]);

    const debtorsBySplit = new Map<string, SplitDebtor[]>();
    for (const r of debtorRows) {
      const list = debtorsBySplit.get(r.split_expense_id) ?? [];
      list.push(rowToDebtor(r));
      debtorsBySplit.set(r.split_expense_id, list);
    }

    return expenseRows.map((row) => ({
      id: row.id,
      selfTxnId: row.self_txn_id ?? '',
      receivableTxnId: row.receivable_txn_id ?? undefined,
      accountId: row.account_id,
      title: row.title,
      totalPaidPaise: row.total_paid_paise,
      mySharePaise: row.my_share_paise,
      receivablePaise: row.receivable_paise,
      splitMode: row.split_mode,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      debtors: debtorsBySplit.get(row.id) ?? [],
    }));
  },

  /**
   * Marks a friend's debt as settled by crediting `targetAccountId` with
   * `entry_kind = 'split_settlement'` (restores bank balance, 0% fake income).
   */
  async settleDebtor(debtorId: string, targetAccountId?: string): Promise<boolean> {
    const db = await getDb();
    const now = new Date().toISOString();

    const debtorRow = await db.getFirstAsync<SplitDebtorRow>(
      'SELECT * FROM split_debtors WHERE id = ?',
      debtorId
    );
    if (!debtorRow || debtorRow.status === 'paid') return false;

    const parentRow = await db.getFirstAsync<SplitExpenseRow>(
      'SELECT * FROM split_expenses WHERE id = ?',
      debtorRow.split_expense_id
    );
    if (!parentRow) return false;

    const remainingPaise = Math.max(0, debtorRow.owed_paise - debtorRow.settled_paise);
    const creditAccountId = targetAccountId ?? parentRow.account_id;
    const settlementTxnId = createId('tx');

    await db.withTransactionAsync(async () => {
      if (remainingPaise > 0) {
        await db.runAsync(
          `INSERT INTO transactions
             (id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind, tax_tag, created_at, updated_at)
           VALUES (?, ?, ?, 'credit', 'cat_income_other', ?, ?, ?, 'manual', 'confirmed', 'split_settlement', NULL, ?, ?)`,
          settlementTxnId,
          creditAccountId,
          remainingPaise,
          `Repayment from ${debtorRow.friend_name}`,
          `Settled split: ${parentRow.title}`,
          now,
          now,
          now
        );
      }

      await db.runAsync(
        `UPDATE split_debtors
         SET status = 'paid', settled_paise = owed_paise, settlement_txn_id = ?, settled_at = ?
         WHERE id = ?`,
        settlementTxnId,
        now,
        debtorId
      );

      const unpaidRow = await db.getFirstAsync<{ n: number }>(
        `SELECT COUNT(*) AS n FROM split_debtors WHERE split_expense_id = ? AND status != 'paid'`,
        parentRow.id
      );
      const nextStatus: SplitExpenseStatus = (unpaidRow?.n ?? 0) === 0 ? 'settled' : 'partial';

      await db.runAsync(
        'UPDATE split_expenses SET status = ?, updated_at = ? WHERE id = ?',
        nextStatus,
        now,
        parentRow.id
      );
    });

    transactionRepo.notifyChanged();
    notifyListeners();
    return true;
  },

  /**
   * Converts an existing SMS (`pending_review` or `confirmed`) or manual debit transaction
   * into a Break-Time Split WITHOUT deleting the original row—preserving `source_ref` so
   * Android's SMS inbox scanner never re-imports the same bank SMS as a duplicate.
   */
  async convertTransactionToSplit(input: ConvertTxnToSplitInput): Promise<SplitExpense> {
    const receivablePaise = input.friends.reduce((sum, f) => sum + f.owedPaise, 0);
    if (receivablePaise <= 0 || input.friends.length === 0) {
      throw new Error('At least one friend share greater than ₹0 is required');
    }

    const db = await getDb();
    const existing = await db.getFirstAsync<{
      id: string;
      account_id: string;
      amount_paise: number;
      direction: 'debit' | 'credit';
      category_id: string;
      merchant: string;
      note: string | null;
      txn_date: string;
      source: string;
      status: string;
      entry_kind: string | null;
    }>(
      `SELECT id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind
       FROM transactions WHERE id = ?`,
      input.transactionId
    );

    if (!existing) {
      throw new Error('Transaction not found');
    }
    if (existing.direction !== 'debit') {
      throw new Error('Only expense transactions can be split');
    }
    if ((existing.entry_kind ?? 'standard') !== 'standard') {
      throw new Error('This entry is already part of a split');
    }
    if (input.mySharePaise + receivablePaise !== existing.amount_paise) {
      throw new Error('Split shares must equal the original transaction amount');
    }

    const now = new Date().toISOString();
    const accountId = input.accountId ?? existing.account_id;
    const categoryId = input.categoryId ?? existing.category_id;
    const title = input.title?.trim() || existing.merchant;
    const splitId = createId('split');
    const totalParticipants = input.friends.length + (input.mySharePaise > 0 ? 1 : 0);
    const friendNamesLabel = input.friends.map((f) => f.name.trim() || 'Friend').join(', ');

    const selfTxnId = input.mySharePaise > 0 ? existing.id : null;
    const receivableTxnId = input.mySharePaise > 0 ? createId('tx') : existing.id;

    const cleanNote = existing.note?.trim();
    const selfNote = cleanNote
      ? `${cleanNote} • Split ${totalParticipants} ways`
      : `Split ${totalParticipants} ways • Friends owe ₹${(receivablePaise / 100).toFixed(0)}`;

    const debtors: SplitDebtor[] = input.friends.map((f) => ({
      id: createId('debtor'),
      splitExpenseId: splitId,
      friendName: f.name.trim() || 'Friend',
      friendPhone: f.phone?.trim() || undefined,
      owedPaise: f.owedPaise,
      settledPaise: 0,
      status: 'unpaid',
      createdAt: now,
    }));

    await db.withTransactionAsync(async () => {
      if (input.mySharePaise > 0) {
        // Update original row IN PLACE (keeps source_ref intact!)
        await db.runAsync(
          `UPDATE transactions
           SET account_id = ?, category_id = ?, merchant = ?, note = ?,
               amount_paise = ?, status = 'confirmed', entry_kind = 'standard', updated_at = ?
           WHERE id = ?`,
          accountId,
          categoryId,
          title,
          selfNote,
          input.mySharePaise,
          now,
          existing.id
        );

        // Add separate receivable row for friends' share
        await db.runAsync(
          `INSERT INTO transactions
             (id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind, tax_tag, created_at, updated_at)
           VALUES (?, ?, ?, 'debit', ?, ?, ?, ?, ?, 'confirmed', 'split_receivable', NULL, ?, ?)`,
          receivableTxnId,
          accountId,
          receivablePaise,
          categoryId,
          `Split: ${title}`,
          `Lent to ${friendNamesLabel}`,
          existing.txn_date,
          existing.source,
          now,
          now
        );
      } else {
        // Paid 100% for friends: reuse original row as receivable (keeps source_ref intact!)
        await db.runAsync(
          `UPDATE transactions
           SET account_id = ?, category_id = ?, merchant = ?, note = ?,
               amount_paise = ?, status = 'confirmed', entry_kind = 'split_receivable', updated_at = ?
           WHERE id = ?`,
          accountId,
          categoryId,
          `Split: ${title}`,
          `Lent to ${friendNamesLabel}`,
          receivablePaise,
          now,
          existing.id
        );
      }

      await db.runAsync(
        `INSERT INTO split_expenses
           (id, self_txn_id, receivable_txn_id, account_id, title, total_paid_paise,
            my_share_paise, receivable_paise, split_mode, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
        splitId,
        selfTxnId,
        receivableTxnId,
        accountId,
        title,
        existing.amount_paise,
        input.mySharePaise,
        receivablePaise,
        input.splitMode,
        now,
        now
      );

      for (const d of debtors) {
        await db.runAsync(
          `INSERT INTO split_debtors
             (id, split_expense_id, friend_name, friend_phone, owed_paise, settled_paise,
              status, created_at)
           VALUES (?, ?, ?, ?, ?, 0, 'unpaid', ?)`,
          d.id,
          d.splitExpenseId,
          d.friendName,
          d.friendPhone ?? null,
          d.owedPaise,
          now
        );
      }
    });

    transactionRepo.notifyChanged();
    notifyListeners();

    return {
      id: splitId,
      selfTxnId: selfTxnId ?? '',
      receivableTxnId,
      accountId,
      title,
      totalPaidPaise: existing.amount_paise,
      mySharePaise: input.mySharePaise,
      receivablePaise,
      splitMode: input.splitMode,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      debtors,
    };
  },

  /**
   * Links an incoming credit SMS (`pending_review` or `confirmed`) to one or more
   * pending `split_debtors` rows atomically (supporting single exact, combined lump-sum
   * like Teashop ₹40 + Lunch ₹120 = ₹160, and partial FIFO allocations).
   * Preserves `source_ref` on the original SMS row to prevent duplicate re-imports.
   */
  async linkCreditToMultipleDebtors(
    input: LinkCreditAllocationsInput
  ): Promise<{ totalAppliedPaise: Paise; unallocatedPaise: Paise; settledCount: number }> {
    const validAllocs = input.allocations.filter((a) => a.appliedPaise > 0);
    if (validAllocs.length === 0) {
      throw new Error('Select at least one pending split to allocate this payment.');
    }

    const db = await getDb();
    const existing = await db.getFirstAsync<{
      id: string;
      account_id: string;
      amount_paise: number;
      direction: 'debit' | 'credit';
      category_id: string;
      merchant: string;
      note: string | null;
      txn_date: string;
      source: string;
      status: string;
      entry_kind: string | null;
    }>(
      `SELECT id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind
       FROM transactions WHERE id = ?`,
      input.creditTxnId
    );

    if (!existing) {
      throw new Error('Incoming credit transaction not found');
    }
    if (existing.direction !== 'credit') {
      throw new Error('Only incoming credit transactions can settle friend splits');
    }
    if ((existing.entry_kind ?? 'standard') !== 'standard') {
      throw new Error('This credit transaction is already linked to a split');
    }

    const totalAppliedPaise = validAllocs.reduce((sum, a) => sum + a.appliedPaise, 0);
    if (totalAppliedPaise > existing.amount_paise) {
      throw new Error('Allocated amount cannot exceed the incoming SMS amount');
    }

    const unallocatedPaise = existing.amount_paise - totalAppliedPaise;
    const now = new Date().toISOString();
    const affectedParentIds = new Set<string>();
    const settledFriendNames = new Set<string>();
    let settledCount = 0;

    await db.withTransactionAsync(async () => {
      for (const alloc of validAllocs) {
        const debtor = await db.getFirstAsync<SplitDebtorRow>(
          'SELECT * FROM split_debtors WHERE id = ?',
          alloc.debtorId
        );
        if (!debtor || debtor.status === 'paid') continue;

        const nextSettled = Math.min(debtor.owed_paise, debtor.settled_paise + alloc.appliedPaise);
        const nextStatus: SplitDebtor['status'] =
          nextSettled >= debtor.owed_paise ? 'paid' : 'partial';

        await db.runAsync(
          `UPDATE split_debtors
           SET settled_paise = ?, status = ?, settlement_txn_id = ?, settled_at = ?
           WHERE id = ?`,
          nextSettled,
          nextStatus,
          existing.id,
          now,
          debtor.id
        );

        affectedParentIds.add(debtor.split_expense_id);
        settledFriendNames.add(debtor.friend_name);
        if (nextStatus === 'paid') settledCount++;
      }

      const namesList = Array.from(settledFriendNames).join(', ') || 'friend';
      const labelMerchant =
        validAllocs.length > 1
          ? `Repayment from ${namesList} (${validAllocs.length} splits)`
          : `Repayment from ${namesList}`;

      const notePrefix = existing.note?.trim() ? `${existing.note.trim()} • ` : '';
      const updatedNote = `${notePrefix}Linked to ${validAllocs.length} split${validAllocs.length === 1 ? '' : 's'}`;

      // Update original SMS row IN PLACE (keeps source_ref intact!)
      await db.runAsync(
        `UPDATE transactions
         SET amount_paise = ?, merchant = ?, note = ?, status = 'confirmed',
             entry_kind = 'split_settlement', updated_at = ?
         WHERE id = ?`,
        totalAppliedPaise,
        labelMerchant,
        updatedNote,
        now,
        existing.id
      );

      // If friend sent extra money beyond owed splits, keep remainder as standard income
      if (unallocatedPaise > 0) {
        await db.runAsync(
          `INSERT INTO transactions
             (id, account_id, amount_paise, direction, category_id, merchant, note,
              txn_date, source, status, entry_kind, tax_tag, created_at, updated_at)
           VALUES (?, ?, ?, 'credit', ?, ?, ?, ?, ?, 'confirmed', 'standard', NULL, ?, ?)`,
          createId('tx'),
          existing.account_id,
          unallocatedPaise,
          existing.category_id,
          existing.merchant,
          `Remainder after split settlement`,
          existing.txn_date,
          existing.source,
          now,
          now
        );
      }

      // Refresh status for every parent split expense touched
      for (const parentId of affectedParentIds) {
        const stats = await db.getFirstAsync<{
          total_count: number;
          paid_count: number;
          partial_sum: number;
        }>(
          `SELECT
             COUNT(*) AS total_count,
             SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
             SUM(settled_paise) AS partial_sum
           FROM split_debtors
           WHERE split_expense_id = ?`,
          parentId
        );

        const total = stats?.total_count ?? 0;
        const paid = stats?.paid_count ?? 0;
        const sumSettled = stats?.partial_sum ?? 0;
        const nextParentStatus: SplitExpenseStatus =
          total > 0 && paid === total ? 'settled' : sumSettled > 0 ? 'partial' : 'open';

        await db.runAsync(
          'UPDATE split_expenses SET status = ?, updated_at = ? WHERE id = ?',
          nextParentStatus,
          now,
          parentId
        );
      }
    });

    transactionRepo.notifyChanged();
    notifyListeners();

    return {
      totalAppliedPaise,
      unallocatedPaise,
      settledCount,
    };
  },
};
