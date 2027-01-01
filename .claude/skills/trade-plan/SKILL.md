---
name: trade-plan
description: Turn a crypto candidate into a written trade plan with entry, invalidation, target and the case against it. Use before every paper entry or waiting order.
---
# Trade plan

Start with the price that proves the idea wrong, then the entry, then the size (O'Shea). Three setups only:

| `--setup` | Needs | Entry | Stop |
|---|---|---|---|
| `breakout` | Trend agrees, tight range under the level, volume near or above normal | Waiting `stop` order beyond the level | Back inside the range, past its last swing |
| `pullback` | Clear trend, orderly drift to support or the 20-day average | Now on a turn, or a waiting `limit` | Beyond the swing that defines the trend |
| `failed-move` | A break of a 7 or 20-day extreme that closes back inside, or price ignoring news | Now, after the close back inside | Beyond the failed extreme |

- Place the stop where the idea is wrong, at least 1 daily ATR away unless structure says otherwise.
- The target is the next level where the other side should appear, and must pay 2R after fees.
- Do not chase. More than 1 daily ATR past the trigger, the trade is gone.
- Write `--against`: the best case for the other side. If it is the stronger one, pass.
- Shorts are simulated. Spot accounts cannot short, so a live copy needs futures approval.

```bash
python3 paper.py open SOL-USD long --at 64 --stop 59 --target 79 --risk 0.005 --hours 24 \
  --setup breakout --thesis "..." --wrong-if "..." --against "..."
```

Leave out `--at` to enter now. Prices above show the format only.
