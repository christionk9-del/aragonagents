# ARAGON Breakout Lab — Troubleshooting Guide

**SIMULATION ONLY — NO BROKER CONNECTION**

## CSV will not import

- Header must include time (or datetime), open, high, low, close.
- Select the contract that matches the file. Grain files should be in cents per bushel.
- 6J should be quoted as USD per JPY, for example 0.0065500.

## Timezone warning

If timestamps have no `Z` or offset, the importer warns you. Confirm whether the export is UTC, exchange time, or chart-local time before you trust session dates and the daily stop.

## Missing bars

Gaps longer than one bar and shorter than six hours are counted as missing bars. Longer gaps are treated as session breaks. Missing bars can change Donchian channels. Inspect the warning before comparing runs.

## No trades

Possible reasons:

- Not enough bars for a 20-bar lookback plus ATR warmup
- No close beyond the prior channel
- Every signal skipped because one contract exceeded $200
- Daily stop already locked the session
- Out-of-sample window too short

Open the skipped-signal list. Each skip has a reason.

## Drawdown numbers disagree

That is expected. Closed-trade max drawdown ignores open-trade marks. Mark-to-market max drawdown includes them. Use both.

## Duplicate alert

The lab keeps the first alert with the same instrument, timeframe, side, signal time, and preset key. A second identical log is detected and not stored twice.

## Access denied after register

Complete test-mode checkout. Workspace APIs require `active_access`.

## I cannot connect a broker

This MVP has no broker connection. A future connection would need a separate explicit approval step.

## Sample results look unlike a market

Bundled files are **SYNTHETIC — NOT HISTORICAL MARKET DATA**. They exist so you can learn the workflow.
