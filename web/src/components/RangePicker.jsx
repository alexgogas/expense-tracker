import { rangeFilter } from '../state.js';
import { sortedMonthList } from '../lib/dataset.js';
import { setRangeFrom, setRangeTo } from '../overview.js';

// From/To month pickers for the shared rangeFilter (Overview, Savings, Transactions and the
// Budgets settings tab all read it). `children` render at the end of the row.
export function RangePicker({ children }) {
  const monthOptions = sortedMonthList();
  return (
    <div id="range-filter-row">
      <label>From
        <select class="cat-select" value={rangeFilter.value.from || ''} onChange={(e) => setRangeFrom(e.currentTarget.value)}>
          {monthOptions.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      <label>To
        <select class="cat-select" value={rangeFilter.value.to || ''} onChange={(e) => setRangeTo(e.currentTarget.value)}>
          {monthOptions.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      {children}
    </div>
  );
}
