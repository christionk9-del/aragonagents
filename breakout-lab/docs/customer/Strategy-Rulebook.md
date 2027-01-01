# ARAGON Breakout Lab — Strategy Rulebook

**SIMULATION ONLY — NO BROKER CONNECTION**  
Experiment defaults, not validated recommendations. Gaps can exceed planned risk.

## Markets, in order

MES, MCL, MGC, 6E, 6B, 6J, ZC, ZW, ZS, MBT.

## Signal

On bar *i*, compute the Donchian high and low from bars *i-20* through *i-1*. Bar *i* is excluded.

- Long signal: close of bar *i* is strictly above that prior 20-bar high.
- Short signal: close of bar *i* is strictly below that prior 20-bar low.

No signal is taken from an incomplete lookback.

## Execution

- Fill at the open of bar *i+1*.
- Long fill = next open + slippage ticks × tick size.
- Short fill = next open − slippage ticks × tick size.
- One position at a time. No pyramiding. No reverse-on-opposite-signal.

## Initial stop

ATR is Wilder ATR(14), known at the signal close.

- Long initial stop = fill price − (ATR multiple × ATR)
- Short initial stop = fill price + (ATR multiple × ATR)
- Supported comparison multiples: 0.5, 0.75, 1.0, 1.5

## Trailing exit

After a bar completes, compute the 10-bar Donchian channel on the latest 10 completed bars.

- Long working stop = max(current stop, 10-bar low)
- Short working stop = min(current stop, 10-bar high)

Stops only tighten. They never widen.

## Stop fills and gaps

- If the next bar opens through the stop, the exit is that open (gap), then adverse slippage.
- Otherwise, if the bar trades through the stop, the exit is the stop price, then adverse slippage.
- A gap can make realized loss larger than the $200 planned risk. The ledger records the actual simulated loss.

## Sizing

Whole contracts only.

Planned risk per contract = stop distance × point value + round-trip modeled fees + round-trip modeled slippage.

Contracts = floor($200 / planned risk per contract).

If one contract exceeds $200, the signal is skipped and logged with that reason.

## Daily stop

Default $600, editable. Session date is the America/Chicago calendar date of the bar. When session realized P&L is at or below −daily stop, new entries lock until the next session date.

## Costs

Each instrument has a documented modeled commission/fee per side and default slippage in ticks. These are experiment inputs, not a broker quote.

## Timeframes

5-minute (`5m`) and 15-minute (`15m`).

## What is not in the rules

- No fixed profit target
- No pyramiding
- No broker routing
- No claim that the rules have a historical edge
