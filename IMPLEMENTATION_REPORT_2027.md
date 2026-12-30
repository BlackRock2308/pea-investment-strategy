# Implementation Report — Strategy 2027 update

Date: 30 December 2026. Nothing has been committed to git; all changes are in the working tree.

## What changed for the user

| Screen | Before | After |
|---|---|---|
| Vue d'ensemble | Phase 1 progress to €20,000, two donuts, 4-way target with stocks | Progress to €10,000 contributed, current allocation, alignment against the 55/30/15 target with tolerance band, geographic look-through against the world index |
| Portefeuille Live | 46 ETZ, €4,520 contributed | Aligned on the broker statement: 96 / 60 / 21 shares, €4,820, €15.03 cash. Otherwise unchanged |
| Objectif 10k (was Trajectoire) | Date for €20,000 computed with an 8.5% return on contributions | Contribution-only timeline to €10,000, three scenarios, actual-versus-planned monthly contributions, market-value projections shown separately as hypotheses |
| Plan DCA | Fixed 12-month calendar at €400 including two stocks, checkboxes | Order of the month computed from live positions and prices; 2027 roadmap with planned versus actual; form to record a real purchase; undo; rules. The 2026 plan is kept as a read-only archive |
| Sélection ETF (replaces Actions dividendes) | Eight individual-stock sheets | The three retained ETFs, 2026 performance in euros, alternatives considered and why |
| Simulateur | Started from contributions, 8.5% default, 17.2% social charges | Starts from market value and tracks contributions separately, 6% default, 18.6% social charges |
| Risques & IPS | 2026 risk map, rules mentioning stocks and €400 | 2027 risk map and rules |

## Files

**New**

| File | Purpose |
|---|---|
| `src/utils/allocation.js` | Pure allocation engine: weights, gaps, monthly order, roadmap simulation, contributions-to-goal, value projection, geographic look-through |
| `src/data/broker.js` | BoursoBank constraints (minimum order €100, Découverte tariff, 0.5% PEA cap, Amundi commission-free) and the brokerage-fee function |
| `src/data/strategy2027.js` | Plan months, scenarios, return assumptions, geographic exposure, written rules |
| `src/data/etfs.js` | Retained ETFs, alternatives, 2026 performance |
| `src/data/history.js` | Dated portfolio snapshots and 2026 contributions (facts only) |
| `src/hooks/useInvestmentLog.js` | Journal of actual operations from 2027 |
| `src/utils/storageSync.js` | Keeps values in sync between components in the same browser tab |
| `src/components/views/EtfsView.jsx` | ETF selection screen |
| `tests/allocation.test.js` | 14 unit tests |
| `PEA_INVESTMENT_STRATEGY_2027.md` | Strategy document |

**Modified**

`src/App.jsx`, `src/data/portfolio.js`, `src/data/risks.js`, `src/hooks/usePortfolio.js`, `src/hooks/useTotalDeposited.js`, `src/hooks/useCashBalance.js`, `src/utils/formatters.js`, `package.json` (added `npm test`), and the views `OverviewView`, `PortfolioTrackerView`, `TrajectoireView`, `DCAView`, `SimulatorView`, `RisksView`.

**Kept but no longer displayed**

`src/components/views/StocksView.jsx` and `src/data/stocks.js` (individual stocks). `src/data/dca.js` is still used, for the archived 2026 plan.

**Not touched**

`netlify/functions/etf-prices.js` — the three tickers are unchanged, so the price function needed no change.

## Calculations changed

1. **Target allocation:** 55 / 30 / 15 across three ETFs (was 52 / 22 / 13 / 13 with stocks).
2. **Goal:** progress is contributions ÷ €10,000. Time to goal is `ceil(remaining ÷ monthly)`; no return is applied to contributions any more.
3. **Monthly order:** all available cash (cash balance + contribution) goes to the ETF with the largest euro gap to target; whole shares; brokerage deducted from the same budget; nothing under €100; two lines from €400.
4. **Brokerage:** €0 for PAEEM; for ESE and ETZ the lower of the Découverte scale and 0.5% of the order.
5. **Recording a purchase:** updates shares, weighted average cost (fees included), cumulative contributions and cash in one step, and appends to the journal. "Undo last entry" reverses it exactly.
6. **Simulator:** starts from market value; capital contributed is tracked as a separate series.

## Data storage

There is no database; the app stores values in the browser (localStorage). Two things changed:

- **Key versions bumped** so the broker-aligned defaults apply: `pea_etf_holdings_v4`, `pea_etf_cost_basis_v4`, `pea_versements_v3`, `pea_cash_balance_v3`. Any shares, cost prices, contributions or cash you had typed into the old version are no longer read; the old keys are left in place, not deleted. Manual price overrides are unaffected.
- **New key** `pea_investment_log_v1` for the journal of actual operations. Planned operations are never stored: they are recomputed, so plan and actuals cannot be confused.

## Tests and validation

| Check | Result |
|---|---|
| `npm test` (14 unit tests on the engine and fee rules) | 14 passed, 0 failed |
| `npm run build` | Succeeds |
| All seven screens opened in a browser with live prices | Rendered, no JavaScript errors |
| Record a purchase, then undo, in a real browser | After recording 14 ETZ at €21.95: 74 shares, cost €20.7708, contributions €5,120, cash €6.19, header at 51.2%. After undo: back to 60 shares, €20.47, €4,820, €15.03 |
| Order below €100 submitted | No change to stored values (the on-screen error message itself was not captured by the test) |

Not tested: the mobile layout and dark mode of the new screens were not checked visually.

## Limitations and manual actions

1. **Deploy.** The changes are local. Commit and deploy to Netlify when you are satisfied.
2. **Data lives in one browser.** The journal is not synchronized between devices. If you use the app on phone and computer, record purchases on one of them only.
3. **Hard-coded dates in one sentence.** The "Le cap" paragraph on the overview states June 2028 and December 2027 as text. The Objectif 10k screen computes the dates live.
4. **Roadmap prices.** The 2027 roadmap is simulated at the prices of 30/12/2026; the order of the month uses live prices and will differ slightly.
5. **Entries dated before January 2027** are added to the totals but do not appear in the 2027 roadmap rows.
6. **Annual maintenance.** `src/data/broker.js` and `src/data/etfs.js` hold facts that change (minimum order, fees, fund data). Review them each December.
7. **Price source.** Prices are still scraped from Boursorama's public pages; if the page layout changes, the app falls back to the broker statement and manual prices.

## Addendum — Performance screen (BoursoBank exports)

**Added**

| File | Purpose |
|---|---|
| `data/performance/*.csv` | Copies of the five BoursoBank exports (originals left where they were) |
| `scripts/build-performance-data.mjs` | Validates the exports and generates the data file. Re-run with `node scripts/build-performance-data.mjs` after replacing the CSVs |
| `src/data/performance2026.js` | Generated: daily series, monthly returns, estimated contributions, key statistics |
| `src/components/views/PerformanceView.jsx` | New "Performance" tab: cumulative performance against the five indices (each can be hidden), month-by-month returns, portfolio value against capital contributed, and a note on the data |

**Changed:** `src/App.jsx` (new tab), `src/data/history.js` and the monthly-contributions chart on the Objectif 10k screen, which now show all of 2026 (January to July contributions, then the pause) instead of May onward.

**Checks on the data**

| Check | Result |
|---|---|
| Portfolio columns identical across the five files | Yes |
| Dates sorted, no duplicates | Yes, 257 rows each |
| Cumulative column equals the compounded daily column | Yes for the portfolio and the European indices; two small breaks on the US indices (7 April, 4 May) |
| Year total against BoursoBank's "Ma performance 2026" | Export as delivered: +19.12%. After correcting 27/11/2026: +15.76%, identical to the broker |
| December against BoursoBank's "performance décembre" | +2.47%, identical |
| CAC 40 against BoursoBank's figure | +3.03%, identical |

**Corrections to earlier statements.** The first version of the strategy document said the contribution history before May 2026 was unknown and explained the gap to the benchmark by the timing of contributions. Both are now corrected in section 5: contributions are dated for the whole of 2026, and the broker's figure is time-weighted, so timing is not the explanation.

**Limitations.** Contribution amounts are inferred and rounded to €50. The comparison indices are not in the same currency or dividend treatment as the portfolio; the screen says so. The data is a fixed 2026 snapshot and does not update by itself.
