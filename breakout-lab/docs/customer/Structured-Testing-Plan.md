# ARAGON Breakout Lab — Structured Testing Plan

**SIMULATION ONLY — NO BROKER CONNECTION**  
This plan is a research discipline. It is not a promise of future results.

## 1. Freeze the question

Write the question before you look at out-of-sample results. Example: “On MES 5m, how do 0.5 / 0.75 / 1.0 / 1.5 ATR initial stops change skipped signals, costs, and both drawdowns?”

## 2. Label the data

- Synthetic samples stay labeled **SYNTHETIC — NOT HISTORICAL MARKET DATA**.
- User CSVs stay labeled user-supplied.
- Record the SHA-256 fingerprint.

## 3. Verify the file

- Contract identifier
- Timeframe 5m or 15m
- Timezone
- Quote units and tick size
- Missing bars
- Rollover assumption: the lab does not auto-roll. Use one contract month or a series you stitched yourself.

## 4. In-sample only

Choose or compare parameters on the in-sample split only. Default split is 70% in-sample / 30% unseen out-of-sample. Do not peek at the unseen window while choosing ATR multiple, timeframe, or daily stop.

## 5. Freeze parameters

Save the preset. Export the parameter snapshot.

## 6. Unseen out-of-sample

Run the frozen preset on the out-of-sample split. Record:

- Net return $ and %
- Closed-trade max drawdown
- Mark-to-market max drawdown
- Win rate
- Expectancy in R
- Profit factor
- Total modeled costs
- Skipped signals
- Trade count

## 7. Discipline review

- Approve or reject simulated signals in the queue
- Journal skipped signals and gap losses
- Complete the validation checklist

## 8. Stop rules for the research itself

Stop and do not promote a result if:

- The out-of-sample window was inspected before freeze
- Costs were turned off to improve the picture
- A synthetic file was described as historical
- A gap loss was omitted from the ledger

## 9. What a completed test is allowed to say

A completed test may say what the rules did on that fingerprinted file under those parameters. It may not say the strategy will make money.
