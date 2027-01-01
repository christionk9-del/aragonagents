# Target customer and value proposition

**Draft for internal use. No customer counts, testimonials, or performance claims.**

## Target customer

A self-directed futures trader or researcher who:

- Wants to test systematic breakout rules before considering any live process
- Trades or studies CME/CBOT/NYMEX/COMEX contracts such as MES, MCL, MGC, 6E, 6B, 6J, ZC, ZW, ZS, MBT
- Already exports OHLC bars from a charting platform
- Cares more about risk ceilings, skipped trades, and review discipline than about signal alerts
- Will accept a simulation-only tool and does not want a broker connection in the first version

Not the target: anyone seeking trade signals, managed accounts, guaranteed returns, or a substitute for a broker platform.

## Problem

Breakout rules are easy to describe and easy to cheat in a spreadsheet: look-ahead channels, fractional contracts, ignored costs, and mixed drawdown definitions. Traders also lack a simple place to freeze parameters before looking at unseen data.

## Value proposition

ARAGON Breakout Lab is a paid research workspace that:

- Encodes one exact intraday Turtle-style rule set
- Sizes whole contracts to a $200 planned-risk ceiling including modeled costs
- Logs skipped signals and daily-stop lockouts
- Separates closed-trade and mark-to-market drawdown
- Fingerprints datasets so a run can be reproduced
- Keeps simulation mode explicit

The product sells testing and execution discipline. It does not sell profits.

## Honest limitations to keep in every sales conversation

- No broker connection
- No live data feed
- Synthetic samples are not market history
- Modeled fees are defaults, not a broker invoice
- Gaps can exceed planned risk
- Past or sample results are not a forecast
