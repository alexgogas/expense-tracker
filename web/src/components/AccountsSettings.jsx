import { useState } from 'preact/hooks';
import { potLabels, iskYtdPct } from '../state.js';
import { todayMonthLabel, monthSortKey } from '../lib/months.js';
import {
  SAVINGS_POTS, potLabel, potEntries, potBalanceSeries, netWorthMonths, netWorthSelectableMonths,
  setPotLabel, setPotBalance, deletePotBalance
} from '../networth.js';

function PotSection({ pot, monthOptions }) {
  const [month, setMonth] = useState(todayMonthLabel());
  const [amount, setAmount] = useState('');
  const entries = potEntries(pot.key);
  const series = potBalanceSeries(pot.key, netWorthMonths());
  const lastMonth = netWorthMonths().at(-1);
  let current = series.data.length ? series.data[series.data.length - 1] : 0;
  // Mirror the chart's ISK YTD % estimate (see buildNetWorthChartData), used until a balance is entered.
  const ytdApplies = pot.key === 'isk' && iskYtdPct.value && !series.hasEntries && lastMonth
    && monthSortKey(lastMonth) >= monthSortKey('Jan-' + todayMonthLabel().split('-')[1]);
  if (ytdApplies) current *= 1 + iskYtdPct.value / 100;
  const amountValue = parseFloat(amount);

  function add() {
    setPotBalance(pot.key, month, amountValue);
    setAmount('');
  }

  return (
    <>
      <h3 class="settings-heading">{potLabel(pot.key)}</h3>
      <div class="mortgage-model-row">
        <label>Name <input type="text" class="budget-input" style={{ width: '180px', textAlign: 'left' }} placeholder={pot.label}
          value={potLabels.value[pot.key] || ''} onChange={(e) => setPotLabel(pot.key, e.currentTarget.value)} /></label>
        <span>{series.hasData
          ? `Latest in chart: ${Math.round(current).toLocaleString()} kr${ytdApplies ? ` (incl. YTD ${iskYtdPct.value > 0 ? '+' : ''}${iskYtdPct.value}%)` : ''}`
          : 'No transfers or balances yet'}</span>
      </div>
      {entries.length > 0 && (
        <div class="table-scroll" style={{ marginTop: '10px' }}>
          <table>
            <thead><tr><th>Month</th><th style={{ textAlign: 'right' }}>Entered balance</th><th /></tr></thead>
            <tbody>
              {entries.slice().reverse().map(e => (
                <tr key={e.month}>
                  <td>{e.month}</td>
                  <td style={{ textAlign: 'right' }}>{Math.round(e.balance).toLocaleString()} kr</td>
                  <td style={{ textAlign: 'right' }}>
                    <button class="btn-sm" onClick={() => deletePotBalance(pot.key, e.month)} aria-label={`Delete ${e.month} balance`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div class="mortgage-model-row">
        <label>Month
          <select class="cat-select" value={month} onChange={(e) => setMonth(e.currentTarget.value)}>
            {monthOptions.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label>Balance (kr) <input type="number" class="budget-input" style={{ width: '110px' }} placeholder="e.g. 50000"
          value={amount} onInput={(e) => setAmount(e.currentTarget.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !isNaN(amountValue)) add(); }} /></label>
        <button class="btn-sm" disabled={isNaN(amountValue)} onClick={add}>
          {entries.some(e => e.month === month) ? 'Replace balance' : 'Add balance'}
        </button>
      </div>
    </>
  );
}

// Settings tab: the savings pots shown in the Net Worth chart next to the Sparkonto balance.
export function AccountsSettings() {
  const today = todayMonthLabel();
  const monthOptions = netWorthSelectableMonths().filter(m => monthSortKey(m) <= monthSortKey(today)).reverse();

  return (
    <>
      <p class="panel-hint">
        Each pot follows the Sparkonto transfers tagged to it (via Settings → Bank references), which
        can't see interest or investment returns. Enter the real balance whenever you check it — from
        that month on, the pot shows that balance plus any later transfers. Use the month-end balance,
        including that month's transfers.
      </p>
      {SAVINGS_POTS.map(pot => <PotSection key={pot.key} pot={pot} monthOptions={monthOptions} />)}
    </>
  );
}
