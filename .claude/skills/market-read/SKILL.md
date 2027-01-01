---
name: market-read
description: Read the crypto market top-down and pick at most three candidates for the paper trader. Use after paper.py scan and before planning any trade.
---
# Market read

1. **Regime.** Read BTC and ETH first: `trend`, place inside the 20-day range, `chg_7d`. Write one line:
   trending up, trending down, or range. If they disagree, call it mixed and halve the risk.
2. **Leaders and laggards.** Compare `chg_7d` and `chg_30d` with BTC. Look for longs in coins that hold up
   when BTC falls, and for shorts in coins that cannot bounce when it rises.
3. **Crowding.** Is everyone already on one side? A crowded move alone is no signal. It becomes one when
   price stops responding to news that should help it (Shapiro).
4. **Catalyst.** Search for why a coin moved more than 2 daily ATRs. No explanation found: write "not found".
5. **Location.** Mark the 7-day and 20-day highs and lows. Trades belong at the edges of ranges or on
   pullbacks in trends. The middle is where to wait.

Name at most three candidates, each with the price that would make it interesting. Also write what would
change the regime line. Coins move together, so three longs are mostly one bet on BTC.

`scan` ranges exclude today. Its daily bars run on UTC, and today's is unfinished.
