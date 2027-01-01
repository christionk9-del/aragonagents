# Discretionary crypto trader

Claude reads the crypto market, decides and writes down why. `paper.py` fills the decisions on a pretend
$10,000 account at live Coinbase prices. **Paper only: there is no order code and no API key here.**

Claude checks in on a schedule. Between checks, stops, targets and waiting orders are replayed from
one-minute prices at the next check. If a minute touches both stop and target, the stop counts.

| What | Where |
|---|---|
| A session, step by step | `.claude/skills/crypto-trader` |
| Mindset, market read, plan, risk, managing, review | the other six folders in `.claude/skills` |
| Where each rule came from, and what was not checked | [SOURCES.md](SOURCES.md) |
| The account and journal | `logs/state.json`, never committed, copied to a private page |

```bash
python3 paper.py status
```

```bash
python3 -m unittest test_paper
```

Limits of the test: fees and slippage are estimates, shorts are simulated (spot accounts cannot short), and
order size is assumed not to move the price. Paper results do not promise real ones.
