import { useState } from 'preact/hooks';
import { dataset } from '../state.js';
import { leafCategories } from '../categories.js';
import { editTransaction } from '../transactions.js';
import { Modal } from './Overlay.jsx';

// Edit one transaction's date, merchant and category (see editTransaction in transactions.js).
export function EditTransactionDialog({ txn, onClose }) {
  const [date, setDate] = useState(txn.txn_date);
  const [merchant, setMerchant] = useState(txn.merchant);
  const [amount, setAmount] = useState(String(txn.amount));
  const [category, setCategory] = useState(txn.category);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [applyToMerchant, setApplyToMerchant] = useState(true);

  const name = merchant.trim() || txn.merchant;
  const merchantNames = [...new Set(dataset.value.map(t => t.merchant))].sort((a, b) => a.localeCompare(b));
  const othersToMove = dataset.value.filter(t => t.id !== txn.id && t.merchant === name && t.category !== category).length;
  const leaves = leafCategories();
  const options = leaves.includes(category) ? leaves : [category, ...leaves];
  const amountValue = parseFloat(amount.replace(',', '.'));
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(amountValue);

  function onMerchantInput(value) {
    setMerchant(value);
    // Joining an existing merchant: start from its category unless one was already picked here.
    const existing = dataset.value.find(t => t.id !== txn.id && t.merchant === value.trim());
    if (existing && !categoryTouched) setCategory(existing.category);
  }

  function save() {
    editTransaction(txn.id, { txn_date: date, merchant, amount: amountValue, category, applyToMerchant });
    onClose();
  }

  return (
    <Modal title="Edit transaction" onClose={onClose} size="small">
      <div class="edit-form">
        <label>Date
          <input type="date" class="budget-input" value={date} onInput={(e) => setDate(e.currentTarget.value)} />
        </label>
        <label>Merchant
          <input type="text" class="budget-input" list="merchant-names" value={merchant}
            onInput={(e) => onMerchantInput(e.currentTarget.value)} />
        </label>
        <datalist id="merchant-names">
          {merchantNames.map(m => <option key={m} value={m} />)}
        </datalist>
        <p class="panel-hint">
          Rename it to split it off as its own merchant (e.g. "{txn.orig?.merchant ?? txn.merchant} - gifts"), or pick an existing name to join that merchant.
        </p>
        <label>Amount (kr)
          <input type="text" inputMode="decimal" class="budget-input" value={amount} onInput={(e) => setAmount(e.currentTarget.value)} />
        </label>
        <label>Category
          <select class="cat-select" value={category} onChange={(e) => { setCategory(e.currentTarget.value); setCategoryTouched(true); }}>
            {options.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label class="edit-check">
          <input type="checkbox" checked={applyToMerchant} onChange={(e) => setApplyToMerchant(e.currentTarget.checked)} />
          <span>
            Use this category for all "{name}" transactions and future imports
            {othersToMove > 0 && ` (moves ${othersToMove} other${othersToMove === 1 ? '' : 's'})`}
          </span>
        </label>
        <p class="panel-hint">
          {txn.card}
          {txn.orig && ` · from the bank as "${txn.orig.merchant}", ${(txn.orig.amount ?? txn.amount).toFixed(2)} kr on ${txn.orig.txn_date}`}
        </p>
        <div class="edit-actions">
          <button class="primary" disabled={!valid} onClick={save}>Save</button>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </Modal>
  );
}
