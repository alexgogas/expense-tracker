// Port of index.html's recategorizeTransaction() — the Transactions browser's inline category
// edit. Recategorizes every transaction with the same merchant (not just the edited row), since a
// merchant's category is meant to be consistent, and records the new category as an override so
// future imports of that merchant categorize the same way.

import { dataset, overrides, rangeFilter } from './state.js';
import { markUnsaved } from './persistence.js';
import { showToast } from './lib/ui.js';
import { monthLabel, monthSortKey } from './lib/months.js';

export function recategorizeTransaction(id, newCategory) {
  recategorizeTransactions([id], newCategory);
}

// Bulk version for the Transactions browser's multi-select: same merchant-wide semantics, applied
// to every merchant among the selected rows at once (one dataset update, one toast).
export function recategorizeTransactions(ids, newCategory) {
  const idSet = new Set(ids);
  const merchants = new Set(dataset.value.filter(t => idSet.has(t.id) && t.category !== newCategory).map(t => t.merchant));
  if (!merchants.size) return;
  let count = 0;
  dataset.value = dataset.value.map(t => {
    if (merchants.has(t.merchant) && t.category !== newCategory) {
      count++;
      return { ...t, category: newCategory };
    }
    return t;
  });
  const nextOverrides = { ...overrides.value };
  merchants.forEach(m => { nextOverrides[m] = newCategory; });
  overrides.value = nextOverrides;
  markUnsaved();
  if (merchants.size > 1) {
    showToast(`Recategorized ${count} transactions from ${merchants.size} merchants to ${newCategory}.`, 'success');
  } else if (count > 1) {
    showToast(`Recategorized all ${count} "${[...merchants][0]}" transactions to ${newCategory}.`, 'success');
  }
}

// The Edit transaction dialog: change one transaction's date, merchant name, amount and category.
// Renaming the merchant (e.g. "Shop - gifts" vs "Shop") splits it off as its own merchant with its
// own category. The bank's original date, merchant and amount are kept in `orig` the first time any
// of them changes, so re-importing that statement doesn't add the transaction again (see
// transactionKey). With `applyToMerchant`, the category also goes to every transaction of the
// (new) merchant name and becomes its override, like the row dropdown; without it, only this
// transaction changes.
export function editTransaction(id, { txn_date, merchant, amount, category, applyToMerchant }) {
  const txn = dataset.value.find(t => t.id === id);
  if (!txn) return;
  const name = merchant.trim() || txn.merchant;
  const value = Number.isFinite(amount) ? amount : txn.amount;
  // `orig` saved before amounts were editable has no amount — the current one is still the bank's.
  const orig = { txn_date: txn.txn_date, merchant: txn.merchant, amount: txn.amount, ...txn.orig };
  const { orig: _previous, ...rest } = txn;
  const edited = { ...rest, txn_date, month: monthLabel(txn_date), merchant: name, amount: value, category };
  if (orig.txn_date !== txn_date || orig.merchant !== name || orig.amount !== value) edited.orig = orig;

  let others = 0;
  dataset.value = dataset.value.map(t => {
    if (t.id === id) return edited;
    if (applyToMerchant && t.merchant === name && t.category !== category) {
      others++;
      return { ...t, category };
    }
    return t;
  });
  if (applyToMerchant) overrides.value = { ...overrides.value, [name]: category };
  markUnsaved();
  const { from, to } = rangeFilter.value;
  const outside = from && to && (monthSortKey(edited.month) < monthSortKey(from) || monthSortKey(edited.month) > monthSortKey(to));
  const parts = ['Transaction updated.'];
  if (others) parts.push(`Also moved ${others} other "${name}" transaction${others === 1 ? '' : 's'} to ${category}.`);
  if (outside) parts.push(`It's now in ${edited.month}, outside the selected period.`);
  showToast(parts.join(' '), 'success');
}
