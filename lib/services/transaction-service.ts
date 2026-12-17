import { buildTransactionRecord, createTransaction, findTransactionById, updateTransaction } from "@/lib/repositories/transaction-repository";
import { RecurrenceRuleRecord, TransactionRecord } from "@/lib/repositories/local-finance-contracts";
import { RecurrenceRuleInput, buildRecurrenceRuleRecord, createRecurrenceRule, reconcileRecurrence } from "@/lib/services/recurrence-service";
import { correctCategoryLabel } from "@/lib/ui/category-label-corrections";
import { normalizeAmount } from "@/lib/validation/amount-normalization";
import { TransactionInput } from "@/lib/validation/transaction-schema";
import { getActiveOwnerScope } from "@/lib/storage/scoped-db";

/** Pure: the recurrence rule input implied by a transaction input, or null when recurrence is off. */
export function buildRecurrenceRuleInputFromTransactionInput(input: TransactionInput): RecurrenceRuleInput | null {
  if (!(input.recurrence?.enabled && input.recurrence.dayOfMonth && input.recurrence.recurrenceType)) {
    return null;
  }

  return {
    dayOfMonth: input.recurrence.dayOfMonth,
    recurrenceType: input.recurrence.recurrenceType,
    unlimitedMode: input.recurrence.unlimitedMode,
    maxCycles: input.recurrence.maxCycles,
    template: {
      name: input.name,
      type: input.type,
      categoryId: input.categoryId,
      categoryName: correctCategoryLabel(input.categoryId),
      amount: normalizeAmount(input.amount),
      notes: input.notes,
      startDate: input.transactionDate,
    },
  };
}

/** Pure: the complete transaction record (normalized fields included) for an input. */
export function buildTransactionRecordFromInput(
  input: TransactionInput,
  ownerScope: string,
  recurrenceRuleId: string | null,
  now: string = new Date().toISOString(),
  id: string = crypto.randomUUID(),
): TransactionRecord {
  return buildTransactionRecord({
    id,
    ownerScope,
    name: input.name,
    type: input.type,
    categoryId: input.categoryId,
    categoryName: correctCategoryLabel(input.categoryId),
    amount: normalizeAmount(input.amount),
    transactionDate: input.transactionDate,
    recurrenceRuleId,
    notes: input.notes,
    source: "manual",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
}

/** Pure: the rule (if any) and transaction records a new input produces, without touching the DB. */
export function buildRecordsFromInput(input: TransactionInput, ownerScope: string, now: string = new Date().toISOString()) {
  const ruleInput = buildRecurrenceRuleInputFromTransactionInput(input);
  const rule: RecurrenceRuleRecord | null = ruleInput ? buildRecurrenceRuleRecord(ruleInput, ownerScope, now) : null;
  const transaction = buildTransactionRecordFromInput(input, ownerScope, rule ? rule.id : null, now);
  return { rule, transaction };
}

export async function createTransactionFromInput(input: TransactionInput, ownerScope = getActiveOwnerScope()) {
  const ruleInput = buildRecurrenceRuleInputFromTransactionInput(input);
  const recurrenceRuleId = ruleInput ? (await createRecurrenceRule(ruleInput, ownerScope)).id : null;

  const created = await createTransaction(buildTransactionRecordFromInput(input, ownerScope, recurrenceRuleId));
  await reconcileRecurrence(ownerScope);

  return created;
}

export async function applyRecurrenceForTransaction(id: string, ownerScope = getActiveOwnerScope()) {
  const tx = await findTransactionById(id, ownerScope);
  if (!tx) {
    return null;
  }

  await reconcileRecurrence(ownerScope);
  return tx;
}

export async function patchTransaction(id: string, patch: Partial<TransactionInput>, ownerScope = getActiveOwnerScope()) {
  const nextPatch: Partial<TransactionRecord> = {};
  if (patch.name !== undefined) nextPatch.name = patch.name;
  if (patch.type !== undefined) nextPatch.type = patch.type;
  if (patch.categoryId !== undefined) {
    nextPatch.categoryId = patch.categoryId;
    nextPatch.categoryName = correctCategoryLabel(patch.categoryId);
  }
  if (patch.amount !== undefined) nextPatch.amount = normalizeAmount(patch.amount);
  if (patch.transactionDate !== undefined) nextPatch.transactionDate = patch.transactionDate;
  if (patch.notes !== undefined) nextPatch.notes = patch.notes;

  return updateTransaction(id, nextPatch, ownerScope);
}
