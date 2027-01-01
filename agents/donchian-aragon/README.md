# Donchian Aragon

An automated breakout bot for Micro Nasdaq futures (MNQ) on Topstep, through the TopstepX API.
It also includes TradingView scripts for other firms. It starts in **practice mode** and sends no
orders until you type `LIVE` in Setup.

**Start here:** [QUICKSTART.txt](QUICKSTART.txt)

## The strategy
- 5-minute bars, regular hours only.
- Buys when price breaks above the high of the last 24 bars, and sells short below the low.
- Enters from 9:35 AM to 1:30 PM New York, at most 3 trades a day.
- First stop is 1 x ATR(14). It then trails the 24-bar channel or 2 x ATR, whichever is tighter.
- Flat at 4:00 PM, with a backup flatten at 4:02.
- Preset: 2 MNQ with a $1,000 daily loss limit.

## What's here
| Path | What it is |
|---|---|
| `Setup`, `Start`, `Stop` | Buttons for Windows (`.bat`) and Mac (`.command`) |
| `live/engine.py` | The strategy rules |
| `live/topstep_bot.py` | Runs the strategy, manages stops and safety limits |
| `live/projectx.py` | Talks to the TopstepX API |
| `live/config.example.json` | Default settings (Setup writes your own `config.json`) |
| `live/test_setup.py` | Safety checks: `python live/test_setup.py` |
| `pine/lucid_mnq_bridge.pine` | TradingView version for LucidFlex; steps in `pine/LUCID_SETUP.md` |
| `pine/mnq_donchian_variant.pine` | TradingView version with plain-English alerts for manual trading |

## Status
- **Backtest:** 476 days, about $42 a day per contract before slippage beyond the modeled cost.
- **Paper test:** 27 sessions through Dec 29, 2026, about $5 a day per contract. Far below the backtest.
- It wins on fewer than half of days. Nearly all profit comes from a few big trend days.
- The bot has been tested only against a simulated broker. It has not yet connected to a real Topstep
  account, and TradingView has not compiled the Pine scripts.

## Keep private
Setup stores your API key in the computer's password store. Never put it in this repo.
`config.json`, `logs/` and `.venv/` are ignored by git.
