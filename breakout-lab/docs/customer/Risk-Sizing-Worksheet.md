# ARAGON Breakout Lab — Risk-Sizing Worksheet

**SIMULATION ONLY — NO BROKER CONNECTION**  
Planned risk ceiling: **$200** including modeled fees and slippage.  
These figures are worksheet defaults, not recommendations.

Formula for one contract:

`risk = |entry − stop| × point value + 2 × commissionPerSide + 2 × slippageTicks × tickValue`

If that amount is greater than $200, skip the entry.

| Symbol | Quote units | Tick size | Tick value | Point value | Modeled fee / side | Default slippage ticks | Round-trip fee | Round-trip 1-tick slippage |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MES | index points | 0.25 | $1.25 | $5 | $0.85 | 1 | $1.70 | $2.50 |
| MCL | USD/barrel | 0.01 | $1.00 | $100 | $0.85 | 1 | $1.70 | $2.00 |
| MGC | USD/troy oz | 0.10 | $1.00 | $10 | $0.85 | 1 | $1.70 | $2.00 |
| 6E | USD/EUR | 0.00005 | $6.25 | $125,000 | $2.10 | 1 | $4.20 | $12.50 |
| 6B | USD/GBP | 0.0001 | $6.25 | $62,500 | $2.10 | 1 | $4.20 | $12.50 |
| 6J | USD/JPY | 0.0000005 | $6.25 | $12,500,000 | $2.10 | 1 | $4.20 | $12.50 |
| ZC | cents/bushel | 0.25 | $12.50 | $50 | $2.10 | 1 | $4.20 | $25.00 |
| ZW | cents/bushel | 0.25 | $12.50 | $50 | $2.10 | 1 | $4.20 | $25.00 |
| ZS | cents/bushel | 0.25 | $12.50 | $50 | $2.10 | 1 | $4.20 | $25.00 |
| MBT | USD/bitcoin | 5 | $0.50 | $0.10 | $1.25 | 1 | $2.50 | $1.00 |

## Worked skip example

If 6E stop distance is 0.00200:

- Price risk = 0.00200 × 125,000 = $250
- Plus $4.20 fees + $12.50 slippage = $266.70
- One contract exceeds $200, so the signal is skipped.

## Worked size example

If MES stop distance is 8.00 points:

- Price risk = 8 × $5 = $40
- Plus $1.70 + $2.50 = $44.20 per contract
- floor(200 / 44.20) = 4 contracts
- Planned risk = $176.80

## Gap warning

The worksheet sizes to the planned stop. If the next bar opens beyond the stop, realized loss can exceed $200. Record the gap. Do not rewrite the planned risk after the fact.
