# ARAGON Breakout Lab — Beginner Guide

**ARAGON Trading Agents**  
**SIMULATION ONLY — NO BROKER CONNECTION**

This guide walks through a first session. The lab is a research and paper-trading workspace. It does not promise profitable trading.

## What you are testing

The experiment is an intraday Turtle-style breakout:

- Enter when a bar **closes** beyond the prior 20-bar Donchian channel.
- The signal bar is **excluded** from that channel.
- The simulated fill is the **next bar open**, plus modeled slippage.
- The initial stop is an ATR multiple: 0.5, 0.75, 1.0, or 1.5.
- The exit is a trailing 10-bar Donchian channel. Stops only tighten.
- There is no fixed profit target and no pyramiding.

These are experiment defaults, not validated recommendations. Market gaps can exceed planned risk.

## First session

1. Create an account with email and password.
2. Complete **test-mode checkout**. The sandbox path grants access without collecting a payment.
3. Open **Workspace** and run the guided first experiment.
4. The guided sample is labeled **SYNTHETIC — NOT HISTORICAL MARKET DATA**.
5. Open **Runs** and read net return, closed-trade max drawdown, and mark-to-market max drawdown as separate numbers.
6. Open **Compare** after you run more than one ATR stop or split.
7. Write a journal note about what the rules did, not about hoped-for profits.

## Account defaults

- Starting simulated account: **$10,000**
- Planned risk ceiling: **$200** per trade, including modeled fees and slippage
- Editable daily stop: **$600**. Once reached, new entries lock for the rest of that Chicago session date.

## Importing your own bars

Use a TradingView chart export or any CSV with `time,open,high,low,close`. Select the matching contract: MES, MCL, MGC, 6E, 6B, 6J, ZC, ZW, ZS, or MBT. Confirm timezone and quote units before you trust a run.

This product does not sign in to TradingView, change account settings, or submit broker orders.

## What this product will not do

- It will not place live or paper broker orders.
- It will not invent historical results, testimonials, or customer counts.
- It will not treat synthetic samples as market history.
