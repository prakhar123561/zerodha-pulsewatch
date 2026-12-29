# Self-review: Zerodha PulseWatch

Scores below use the PRD rubric (section 7). Fill in the **Score** column only after running each check on your phone. Mark anything you couldn't verify as a gap, not a pass.

## State & Tick Handling (25)

| Check | Points | Evidence | Score |
|---|---|---|---|
| Tick engine with interval, tick size, band and seeded randomness behind a source interface | 6 | `ticks/SimulatedTickSource.ts`, `ticks/TickEngine.ts`, `ticks/random.ts` | |
| Only changed rows re-render; smooth in normal and stress mode | 7 | `state/marketStore.ts` (unchanged quotes keep their reference), `components/PriceRow.tsx` (per-symbol selector, `memo`). Check: stress mode scroll on device | |
| Colour and arrow cues, flash, SIMULATED label | 4 | `PriceRow.tsx`, `WatchlistScreen.tsx` header | |
| Pause on background, resume from last prices; pull-to-refresh | 4 | `ticks/startMarket.ts`, `data/lastPrices.ts`, `refreshTicks()` | |
| Search with debounce and ranking; add/remove with limit and Undo | 4 | `domain/search.ts`, `hooks/useDebouncedValue.ts`, `state/watchlistStore.ts` | |

## P&L Calculation Accuracy (25)

| Check | Points | Evidence | Score |
|---|---|---|---|
| Worked example matches to the paisa in the app | 8 | `domain/portfolio.test.ts` (P1–P3), `domain/executeTrade.ts`. Check: Portfolio screen after the example | |
| Integer paise everywhere; correct rounding and Indian formatting | 5 | `domain/money.ts`, `domain/format.ts`, `domain/portfolio.ts` | |
| Order validation (cash, holdings, quantity rules, index trading, double-tap) | 7 | `domain/orders.ts` and tests P4–P7, `components/OrderSheet.tsx` (disabled while submitting) | |
| Unrealized %, day's P&L and portfolio summary correct | 5 | `domain/valuation.ts` and tests, `screens/PortfolioScreen.tsx` | |

## Chart & UI Polish (20)

| Check | Points | Evidence | Score |
|---|---|---|---|
| 1D / 1W / 1M chart with correct colour rule and live 1D append | 8 | `domain/series.ts` and tests, `components/LineChart.tsx`, `screens/DetailScreen.tsx` | |
| Clean, consistent layout for all four screens; readable numbers | 6 | Check on device. Numbers use Indian grouping | |
| Loading skeletons, empty states, error states, banners | 6 | Skeleton rows in `PriceRow`, `EmptyState` on each list, `LoadErrorScreen`, `AlertBanner` | |

## Local Persistence (15)

| Check | Points | Evidence | Score |
|---|---|---|---|
| Watchlist, holdings, cash, trades, alerts and prices restored after force-close | 7 | `data/db.ts`, `data/lastPrices.ts`, `state/*Store.ts`. Check: force-close test | |
| Atomic trade writes; corrupted-data recovery flow | 5 | `domain/executeTrade.ts` (one transaction), `screens/LoadErrorScreen.tsx`, `App.tsx` | |
| Alerts trigger once; badge and Triggered section persist | 3 | `domain/alerts.ts` and test P9, `state/alertStore.ts` | |

## Testing & README (15)

| Check | Points | Evidence | Score |
|---|---|---|---|
| Unit tests P1–P10 present and passing | 7 | `npx jest` output (attach a screenshot) | |
| README: screenshots, stack, architecture, P&L rules, how to run, limitations | 5 | `README.md`. Screenshots still needed in `docs/screenshots/` | |
| Screen recording; daily commits with clear messages | 3 | Recording link and `git log` (attach both) | |

## Gaps and notes

- Bonus items (v1.1.0): chart scrubbing (+3) and multiple watchlists (+2). Total bonus: +5.
- Release: https://github.com/prakhar123561/zerodha-pulsewatch/releases/tag/v1.1.0
- Known limitations are listed in the README, including E12 (missed crossings within a tick gap) and the simulated prices.
- Anything I couldn't check on a device is marked above, rather than counted as a pass.
