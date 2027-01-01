---
name: trade-risk
description: Position size and account limits for the paper crypto trader, from the Market Wizards risk rules. Use when sizing a trade, adding exposure, or during a drawdown.
---
# Risk

Size matters more than entry. `paper.py` enforces the limits; this is how to choose inside them.

| Limit | Value |
|---|---|
| Risk per trade, fees included | 1% at most, 0.5% as the default |
| All open trades and waiting orders | 3% |
| Positions and orders | 4, no leverage, one per coin |
| Loss since midnight Central | 2%, then no new trades that day |
| Drawdown from peak | 5% halves the maximum risk, 10% halts trading |
| Fees as a share of the risk | 35% at most, so stops are rarely under 5% |

- First 20 trades: 0.5% at most. A new trader has not shown an edge.
- Use 0.25% in a mixed regime, or when it adds to a bet already on.
- After three losses in a row, use 0.25% until a winner. Trying harder is not the cure; less is.
- After a run of wins, keep size the same. Trouble often follows the best stretch.
- Never add to a loser or widen a stop. The broker refuses both.
- Count correlated coins as one position when judging how much is at stake.
- If a position is big enough to change how you would manage it, it is too big.

At the 10% halt, close nothing in a hurry, review, and ask the owner. Do not restart the account.
