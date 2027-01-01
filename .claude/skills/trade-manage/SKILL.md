---
name: trade-manage
description: Manage open paper crypto trades, covering holds, stop moves, partial exits and early exits. Use on every open position at the start of each session.
---
# Managing a trade

Ask of each trade: **with no position, would I enter this here, with this stop and target?** Judge the risk
and reward as they stand now, not as they were at entry. The market does not know your entry price.

- **Wrong:** if `wrong_if` has happened, close now. Do not wait for the stop or for break-even.
- **Not working:** after 3 days without reaching +0.5R, close unless the thesis has visibly improved.
- **Working:** leave it alone until +1R. Then move the stop behind a new swing, never to a round number
  just to feel safe. A break-even stop is not free: fees still cost money there.
- **Paying yourself:** at +1.5R you may sell a third with `--part 0.33`. Let the rest run to the target.
- **Weekend:** before Friday evening Central, close or trim anything you would not want to hold through thin
  trading (from Brandt's habit; crypto trades on, but liquidity drops).
- **News against you with no price reaction** is strength. News for you with no reaction is a warning.

```bash
python3 paper.py stop 3 61.5 --why "behind the new 4-hour low"
python3 paper.py close 3 --part 0.33 --why "+1.5R, paying myself"
```

Write why for each change, and for each decision to hold.
