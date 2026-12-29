# Zerodha PulseWatch

A simulated stock watchlist for Android. Track prices, buy and sell with virtual money, set price alerts, and keep everything after you close the app.

**Important:** PulseWatch uses no real market data and no real money. Prices come from a built-in simulator that moves them randomly around each stock's starting price. Trades use virtual cash of ₹10,00,000.

## Screenshots

Add screenshots to `docs/screenshots/` and link them here:

- Watchlist with live prices and the SIMULATED label
- Stock detail with the 1D chart
- Order sheet and a blocked order message
- Portfolio after the worked example (buy 10, buy 5, sell 6)
- Alert banner and the Triggered list

## Screen recording

Link: _add your unlisted YouTube, Google Drive or GitHub Release link_

## Stack and why

- **React Native with Expo and TypeScript.** Fast to set up, and it runs on Android from one codebase.
- **Zustand** for state. Each price row subscribes only to its own symbol, so a tick re-renders only the rows that changed.
- **expo-sqlite** for local storage. Each trade is one transaction, so a failed or interrupted trade changes nothing.
- **@shopify/flash-list** for the watchlist, and **react-native-svg** for the charts.
- **Jest** for the money, P&L, order, alert and search logic.

## Architecture

```mermaid
flowchart LR
  Sim[SimulatedTickSource] --> Engine[TickEngine]
  Engine --> Market[marketStore]
  Engine --> Alerts[alertStore]
  Market --> UI[Watchlist, Detail, Portfolio]
  Alerts --> Banner[AlertBanner]
  UI --> Trade[executeTrade]
  Trade --> DB[(SQLite transaction)]
  Market --> Save[last_prices]
  Save --> DB
```

- `src/domain/`: pure functions for money, P&L, validation, search, chart series and alerts. No UI code, and each has unit tests.
- `src/ticks/`: the seeded simulator, the tick engine, and the start-up and background handling.
- `src/state/`: Zustand stores for market prices, the watchlist, alerts and the portfolio.
- `src/data/`: database schema, opening and seeding, and saved prices.
- `src/screens/` and `src/components/`: the UI.

## P&L rules

All money is stored as integer paise (₹1 = 100 paise). Floats are never used for money.

- **Average cost:** the holding stores total cost, not the average. The average is derived for display only and never fed back into calculations.
- **Buy:** quantity increases, and total cost increases by quantity × price.
- **Sell:** the cost removed is `round-half-up(total cost × sell quantity ÷ holding quantity)`. Realized P&L is `sell quantity × price − cost removed`.
- **Unrealized P&L:** `quantity × last price − total cost`.
- **Percentages:** `change ÷ base`, rounded half-up to 2 decimal places.
- **Realized P&L in the summary:** the sum over the trade log, so it survives a holding being fully sold.

Worked example (tests P1 to P3): buy 10 at ₹1,500.00 and 5 at ₹1,560.50. Average is ₹1,520.17, total cost is ₹22,802.50. Sell 6 at ₹1,600.00. Realized P&L is ₹479.00, remaining cost is ₹13,681.50, and 9 shares remain.

## Rules

- **Quantity:** a whole number from 1 to 10,000. Commas and spaces are stripped first.
- **Buy:** the value must not exceed available cash.
- **Sell:** you can only sell shares you hold.
- **Indices** can't be traded.
- **Watchlist:** up to 50 symbols. Removals can be undone for 4 seconds.
- **Alerts:** a target above zero, up to 20 active. An ABOVE alert can't be set at or below the current price, and a BELOW alert can't be set at or above it.

## How to run

```bash
npm install
npx expo start
```

Open the app in Expo Go on an Android phone, or in an Android emulator. For the APK, run:

```bash
npx eas-cli build -p android --profile preview
```

## Tests

```bash
npx jest
```

The tests cover P1–P10 and the validation and valuation rules. The UI was tested by hand on an Android phone using the checks in the Week 1 plan.

## What's new in v1.1.0

- **Chart scrubbing:** drag sideways across any chart to see the price and time at that point.
- **Multiple watchlists:** create up to 10 named lists and switch between them. Your existing watchlist is kept.

## Release

Download the APK: https://github.com/prakhar123561/zerodha-pulsewatch/releases/tag/v1.1.0

## Tests

`npx jest` runs 32 tests in 6 suites. They cover P1–P10, validation, valuation, scrubbing, and watchlist names.

## Known limitations

- **Prices are simulated.** The starting prices in `src/data/instruments.json` are development values, not live quotes. They should not be treated as real market data.
- **Crossings within a tick gap** may be missed (PRD edge case E12). An alert triggers only when the price crosses its target between two consecutive ticks.
- **1W and 1M charts** are generated from the simulator, not real history.
- **Trades execute at the last simulated price.** There is no slippage or bid/ask spread.
- **Background notifications** are not implemented. Alerts work only while the app is open.
- **Tested on Android only.**

## Screenshots

![Watchlist](docs/screenshots/watchlist.jpeg)
![1D chart](docs/screenshots/chart-1d.jpeg)
![Order error](docs/screenshots/order-error.jpeg)
![Portfolio](docs/screenshots/portfolio.jpeg)