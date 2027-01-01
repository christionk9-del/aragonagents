#!/usr/bin/env python3
"""Paper broker for the discretionary crypto trader.

It has no order code and uses no API key: it reads Coinbase's public prices and
keeps a simulated account in logs/state.json. Claude makes the decisions; this
file fills them, replays stops minute by minute and enforces the risk limits.
"""
import argparse
import json
import os
import statistics as st
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

API = "https://api.coinbase.com/api/v3/brokerage/market/products"
STATE = Path(os.environ.get("PAPER_STATE", Path(__file__).parent / "logs" / "state.json"))
CT = ZoneInfo("America/Chicago")

START_EQUITY = 10_000.0
TAKER, MAKER = 0.009, 0.005   # Coinbase Advanced US entry tier, listed since Sep 2026
SLIP = 0.0005                 # assumed, on market and stop fills
SHORT_CARRY_8H = 0.0003       # assumed cost of holding a short

MAX_RISK = 0.01               # of equity, per trade, fees included
MAX_OPEN_RISK = 0.03          # all open trades and waiting orders together
MAX_POSITIONS = 4
MAX_GROSS = 1.0               # no leverage
DAY_STOP = 0.02               # no new trades after losing this much since midnight CT
HALF_SIZE_DD, HALT_DD = 0.05, 0.10
MIN_NET_R = 2.0
MAX_FEE_R = 0.35              # fees may use at most this share of the risk
STABLE = {"USDT", "USDC", "DAI", "PYUSD", "EURC", "USDS", "USD1", "PAXG", "XAUT"}


class Refused(Exception):
    """An order broke a rule."""


# ---------- prices ----------
def get(path, **q):
    url = f"{API}{path}" + ("?" + urllib.parse.urlencode(q) if q else "")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                return json.load(r)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def candles(pid, gran, secs, start, end):
    """Oldest first, as dicts of floats; start and end are unix seconds."""
    out, a = {}, int(start)
    while a < end:
        b = min(a + 300 * secs, int(end))
        for c in get(f"/{pid}/candles", start=a, end=b, granularity=gran).get("candles", []):
            t = int(c["start"])
            if start <= t < end:
                out[t] = {"t": t, **{k: float(c[k]) for k in ("open", "high", "low", "close", "volume")}}
        a = b
    return [out[t] for t in sorted(out)]


def quote(pid):
    d = get(f"/{pid}/ticker", limit=1)
    bid, ask = float(d["best_bid"]), float(d["best_ask"])
    if not 0 < bid <= ask:
        raise Refused(f"bad quote for {pid}")
    return bid, ask


# ---------- account ----------
def new_state(now):
    return {"start_equity": START_EQUITY, "started": now, "realized": 0.0, "peak": START_EQUITY,
            "day": None, "day_equity": START_EQUITY, "next_id": 1, "last_tick": now,
            "positions": [], "orders": [], "trades": [], "journal": [], "equity": []}


def load():
    return json.loads(STATE.read_text()) if STATE.exists() else None


def save(s):
    STATE.parent.mkdir(parents=True, exist_ok=True)
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps(s, indent=1))
    tmp.replace(STATE)


def sign(p):
    return 1 if p["side"] == "long" else -1


def equity(s, marks):
    """Marked at the closing side of the book, before the cost of getting out."""
    return s["start_equity"] + s["realized"] + sum(
        sign(p) * p["qty"] * (marks[p["product"]] - p["entry"]) for p in s["positions"])


def risk_at_stop(p):
    """Cash lost from the entry price if the stop fills, exit cost included."""
    move = sign(p) * (p["entry"] - p["stop"])
    return max(0.0, p["qty"] * (move + p["stop"] * (TAKER + SLIP)))


def log(s, now, kind, text, **extra):
    s["journal"].append({"t": now, "kind": kind, "text": text, **extra})


def plan(side, entry, stop, target, entry_fee=TAKER):
    """Per-unit risk and reward after fees; refuses a plan that cannot pay."""
    d = 1 if side == "long" else -1
    if min(entry, stop, target) <= 0 or d * (entry - stop) <= 0 or d * (target - entry) <= 0:
        raise Refused("stop and target must sit on opposite sides of the entry")
    fees_loss = entry * entry_fee + stop * (TAKER + SLIP)
    risk = d * (entry - stop) + fees_loss
    reward = d * (target - entry) - entry * entry_fee - target * MAKER
    if fees_loss / risk > MAX_FEE_R:
        raise Refused(f"fees are {fees_loss / risk:.0%} of the risk, limit {MAX_FEE_R:.0%}: stop too tight")
    if reward / risk < MIN_NET_R:
        raise Refused(f"net reward is {reward / risk:.2f}R, minimum {MIN_NET_R}R")
    return risk, reward / risk


def size(s, eq, entry, unit_risk, risk_pct):
    """Quantity allowed by every account limit, or Refused."""
    if not 0 < risk_pct <= MAX_RISK:
        raise Refused(f"risk must be above 0 and at most {MAX_RISK:.0%}")
    dd = round(1 - eq / s["peak"], 9)   # so exactly 10% counts as 10%
    if dd >= HALT_DD:
        raise Refused(f"drawdown {dd:.1%}: trading is halted until the owner decides")
    if eq <= s["day_equity"] * (1 - DAY_STOP):
        raise Refused("daily loss limit reached: no new trades until tomorrow")
    if dd >= HALF_SIZE_DD:
        risk_pct = min(risk_pct, MAX_RISK / 2)
    if len(s["positions"]) + len(s["orders"]) >= MAX_POSITIONS:
        raise Refused(f"already at {MAX_POSITIONS} positions and orders")
    used = sum(map(risk_at_stop, s["positions"])) + sum(o["risk_cash"] for o in s["orders"])
    cash = eq * risk_pct
    if used + cash > eq * MAX_OPEN_RISK + 1e-9:
        raise Refused(f"open risk would be {(used + cash) / eq:.1%}, limit {MAX_OPEN_RISK:.0%}")
    gross = sum(p["qty"] * p["entry"] for p in s["positions"] + s["orders"])
    qty = min(cash / unit_risk, max(0.0, eq * MAX_GROSS - gross) / entry)
    if qty * entry < 10:
        raise Refused("no buying power left")
    return qty


def enter(s, now, o, price, fee_rate):
    fee = o["qty"] * price * fee_rate
    s["realized"] -= fee
    p = {k: o[k] for k in ("id", "product", "side", "qty", "stop", "target", "setup", "thesis",
                           "wrong_if", "against")}
    p.update(entry=price, opened=now, initial_stop=o["stop"], initial_qty=o["qty"],
             risk_cash=o["risk_cash"], net=-fee, fees=fee, exits=[], carry_to=now)
    s["positions"].append(p)
    log(s, now, "entry", f"{p['side']} {p['product']} at {price:g}, stop {p['stop']:g}, "
        f"target {p['target']:g}. {p['thesis']}", id=p["id"])


def leave(s, now, p, price, qty, fee_rate, why):
    qty = min(qty, p["qty"])
    fee = qty * price * fee_rate
    pnl = sign(p) * qty * (price - p["entry"]) - fee
    s["realized"] += pnl
    p["net"] += pnl
    p["fees"] += fee
    p["qty"] -= qty
    p["exits"].append({"t": now, "price": price, "qty": qty, "why": why})
    done = p["qty"] <= p["initial_qty"] * 1e-9
    if done:
        s["positions"].remove(p)
        s["trades"].append({**{k: p[k] for k in (
            "id", "product", "side", "setup", "entry", "opened", "initial_stop", "initial_qty",
            "target", "risk_cash", "net", "fees", "exits", "thesis")},
            "closed": now, "r": p["net"] / p["risk_cash"]})
    log(s, now, "exit", f"{'closed' if done else 'trimmed'} {p['product']} at {price:g}: {why}"
        + (f". Result {p['net']:+.2f} ({p['net'] / p['risk_cash']:+.2f}R)" if done else ""), id=p["id"])


def carry(s, p, now):
    if p["side"] == "short" and now > p["carry_to"]:
        cost = p["qty"] * p["entry"] * SHORT_CARRY_8H * (now - p["carry_to"]) / 28800
        s["realized"] -= cost
        p["net"] -= cost
    p["carry_to"] = max(now, p["carry_to"])


def replay(s, bars_by_product, upto):
    """Run finished one-minute bars past the stops, targets and waiting orders.

    When a bar touches both stop and target the stop wins, and a bar that opens
    beyond the stop fills at its open.
    """
    events = sorted(((b["t"], pid, b) for pid, bars in bars_by_product.items() for b in bars),
                    key=lambda e: e[:2])
    for t, pid, b in events:
        end = t + 60
        fresh = set()
        for o in [o for o in s["orders"] if o["product"] == pid and t >= o["placed"]]:
            d = 1 if o["side"] == "long" else -1
            if t >= o["expires"]:
                s["orders"].remove(o)
                log(s, end, "expired", f"{o['side']} {pid} order at {o['entry']:g} never filled", id=o["id"])
                continue
            if o["type"] == "stop":      # break of a level: pay up
                if d * ((b["high"] if d > 0 else b["low"]) - o["entry"]) < 0:
                    continue
                price = (max if d > 0 else min)(o["entry"], b["open"]) * (1 + d * SLIP)
                fee = TAKER
            else:                        # limit: must trade through the level
                if d * ((b["low"] if d > 0 else b["high"]) - o["entry"]) >= 0:
                    continue
                price, fee = o["entry"], MAKER
            s["orders"].remove(o)
            if d * (o["target"] - price) <= 0 or d * (price - o["stop"]) <= 0:
                log(s, end, "cancelled", f"{pid} gapped past the whole plan, order dropped", id=o["id"])
                continue
            # A gapped fill keeps the planned cash risk by buying less.
            unit = d * (price - o["stop"]) + price * fee + o["stop"] * (TAKER + SLIP)
            o["qty"] = min(o["qty"], o["risk_cash"] / unit)
            enter(s, end, o, price, fee)
            fresh.add(o["id"])
        for p in [p for p in s["positions"] if p["product"] == pid]:
            if t < p["opened"] and p["id"] not in fresh:
                continue
            d = sign(p)
            carry(s, p, end)
            if d * ((b["low"] if d > 0 else b["high"]) - p["stop"]) <= 0:
                worst = p["stop"] if p["id"] in fresh else (min if d > 0 else max)(p["stop"], b["open"])
                leave(s, end, p, worst * (1 - d * SLIP), p["qty"], TAKER, "stop")
            elif p["id"] not in fresh and d * ((b["high"] if d > 0 else b["low"]) - p["target"]) > 0:
                leave(s, end, p, p["target"], p["qty"], MAKER, "target")
    for o in [o for o in s["orders"] if upto >= o["expires"]]:
        s["orders"].remove(o)
        log(s, upto, "expired", f"{o['side']} {o['product']} order at {o['entry']:g} never filled", id=o["id"])
    s["last_tick"] = upto


def marks_for(s):
    out = {}
    for p in s["positions"]:
        bid, ask = quote(p["product"])
        out[p["product"]] = bid if p["side"] == "long" else ask
    return out


def sync(s, now):
    """Bring the account up to the last finished minute and mark it."""
    upto = now // 60 * 60
    names = {x["product"] for x in s["positions"] + s["orders"]}
    replay(s, {n: candles(n, "ONE_MINUTE", 60, s["last_tick"], upto) for n in names}, upto)
    eq = equity(s, marks_for(s))
    day = datetime.fromtimestamp(now, CT).date().isoformat()
    if s["day"] != day:
        s["day"], s["day_equity"] = day, eq
    s["peak"] = max(s["peak"], eq)
    s["equity"].append([now, round(eq, 2)])
    return eq


# ---------- market read ----------
def atr(bars, n=14):
    tr = [max(b["high"] - b["low"], abs(b["high"] - a["close"]), abs(b["low"] - a["close"]))
          for a, b in zip(bars, bars[1:])]
    return st.fmean(tr[-n:])


def read_market(pid, now):
    d = candles(pid, "ONE_DAY", 86400, now // 86400 * 86400 - 99 * 86400, now)
    h = candles(pid, "ONE_HOUR", 3600, now - 240 * 3600, now)
    if len(d) < 60 or len(h) < 100:
        return None
    c = [b["close"] for b in d]
    px, prior = h[-1]["close"], d[:-1]
    f = {"product": pid, "price": px,
         "vs_20d_avg": px / st.fmean(c[-20:]) - 1, "vs_50d_avg": px / st.fmean(c[-50:]) - 1,
         "chg_1d": px / h[-25]["close"] - 1, "chg_7d": px / c[-8] - 1, "chg_30d": px / c[-31] - 1,
         "atr_day": atr(d) / px, "atr_hour": atr(h, 48) / px,
         "high_20d": max(b["high"] for b in prior[-20:]), "low_20d": min(b["low"] for b in prior[-20:]),
         "high_7d": max(b["high"] for b in prior[-7:]), "low_7d": min(b["low"] for b in prior[-7:]),
         "vol_vs_20d": sum(b["volume"] for b in h[-24:]) / st.fmean(b["volume"] for b in prior[-20:])}
    up, down = f["vs_20d_avg"] > 0 and f["vs_50d_avg"] > 0, f["vs_20d_avg"] < 0 and f["vs_50d_avg"] < 0
    f["trend"] = "up" if up else "down" if down else "mixed"
    f["last_days"] = [[datetime.fromtimestamp(b["t"], timezone.utc).strftime("%m-%d"),
                       b["open"], b["high"], b["low"], b["close"]] for b in d[-8:]]
    f["last_4h"] = [[max(b["high"] for b in h[i:i + 4]), min(b["low"] for b in h[i:i + 4]),
                     h[i:i + 4][-1]["close"]] for i in range(len(h) - 24, len(h), 4)]
    return f


def universe(n):
    rows = [p for p in get("", product_type="SPOT", limit=1000)["products"]
            if p["product_id"].endswith("-USD") and p["product_id"][:-4] not in STABLE
            and not p.get("trading_disabled")]
    rows.sort(key=lambda p: -float(p.get("approximate_quote_24h_volume") or 0))
    return [p["product_id"] for p in rows[:n]]


# ---------- report ----------
def stats(s, eq):
    rs = [t["r"] for t in s["trades"]]
    wins, losses = [r for r in rs if r > 0], [r for r in rs if r <= 0]
    return {"equity": round(eq, 2), "return_pct": round((eq / s["start_equity"] - 1) * 100, 2),
            "drawdown_pct": round((1 - eq / s["peak"]) * 100, 2), "closed_trades": len(rs),
            "win_rate": round(len(wins) / len(rs), 2) if rs else None,
            "avg_win_r": round(st.fmean(wins), 2) if wins else None,
            "avg_loss_r": round(st.fmean(losses), 2) if losses else None,
            "expectancy_r": round(st.fmean(rs), 2) if rs else None,
            "fees_paid": round(sum(t["fees"] for t in s["trades"]) + sum(p["fees"] for p in s["positions"]), 2),
            "open_risk_pct": round((sum(map(risk_at_stop, s["positions"]))
                                    + sum(o["risk_cash"] for o in s["orders"])) / eq * 100, 2),
            "sample": f"{len(rs) % 20}/20 of batch {len(rs) // 20 + 1}"}


def find(s, tid, where="positions"):
    for x in s[where]:
        if x["id"] == tid:
            return x
    raise Refused(f"no {where[:-1]} with id {tid}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init")
    sub.add_parser("status")
    q = sub.add_parser("scan"); q.add_argument("-n", type=int, default=12)
    q = sub.add_parser("note"); q.add_argument("text")
    q = sub.add_parser("open")
    q.add_argument("product"); q.add_argument("side", choices=["long", "short"])
    q.add_argument("--stop", type=float, required=True); q.add_argument("--target", type=float, required=True)
    q.add_argument("--risk", type=float, default=0.005, help="share of equity, 0.005 is half a percent")
    q.add_argument("--setup", required=True); q.add_argument("--thesis", required=True)
    q.add_argument("--wrong-if", required=True); q.add_argument("--against", required=True)
    q.add_argument("--at", type=float, help="wait for this price instead of entering now")
    q.add_argument("--type", choices=["stop", "limit"], default="stop"); q.add_argument("--hours", type=float, default=24)
    q = sub.add_parser("close"); q.add_argument("id", type=int)
    q.add_argument("--part", type=float, default=1.0); q.add_argument("--why", required=True)
    q = sub.add_parser("stop"); q.add_argument("id", type=int); q.add_argument("price", type=float)
    q.add_argument("--why", required=True)
    q = sub.add_parser("cancel"); q.add_argument("id", type=int); q.add_argument("--why", required=True)
    a = ap.parse_args(argv)
    now = int(time.time())

    if a.cmd == "scan":
        out = []
        for pid in universe(a.n):
            f = read_market(pid, now)
            if f:
                out.append({k: float(f"{v:.5g}") if isinstance(v, float) else v for k, v in f.items()})
        print("\n".join(json.dumps(f) for f in out))
        return

    s = load()
    if a.cmd == "init":
        if s:
            raise Refused("an account already exists; it is never reset by this tool")
        s = new_state(now)
    if not s:
        raise Refused("no account here: restore logs/state.json from the journal page, or run init once")
    eq = sync(s, now)
    save(s)                        # fills that happened count even if the new request is refused
    now_done = s["last_tick"]

    if a.cmd == "note":
        log(s, now, "note", a.text)
    elif a.cmd == "open":
        pid = a.product.upper()
        bid, ask = quote(pid)
        if any(x["product"] == pid for x in s["positions"] + s["orders"]):
            raise Refused(f"already in {pid}: no adding, no averaging")
        d = 1 if a.side == "long" else -1
        px = ask if d > 0 else bid
        waiting = a.at is not None
        if waiting:
            if d * (a.at - px) * (1 if a.type == "stop" else -1) <= 0:
                raise Refused(f"a {a.type} order at {a.at:g} would fill at once (price {px:g})")
            entry, fee = a.at, TAKER if a.type == "stop" else MAKER
        else:
            entry, fee = px * (1 + d * SLIP), TAKER
        unit, rr = plan(a.side, entry, a.stop, a.target, fee)
        qty = size(s, eq, entry, unit, a.risk)
        o = {"id": s["next_id"], "product": pid, "side": a.side, "qty": qty, "entry": entry,
             "stop": a.stop, "target": a.target, "setup": a.setup, "thesis": a.thesis,
             "wrong_if": a.wrong_if, "against": a.against, "risk_cash": qty * unit, "net_r": round(rr, 2)}
        s["next_id"] += 1
        if waiting:
            o.update(type=a.type, placed=now_done + 60, expires=int(now + a.hours * 3600))
            s["orders"].append(o)
            log(s, now, "order", f"{a.side} {pid} waiting at {a.at:g}, stop {a.stop:g}, target {a.target:g} "
                f"({rr:.1f}R net). {a.thesis}", id=o["id"])
        else:
            enter(s, now, o, entry, fee)
    elif a.cmd == "close":
        p = find(s, a.id)
        if not 0 < a.part <= 1:
            raise Refused("--part must be above 0 and at most 1")
        bid, ask = quote(p["product"])
        carry(s, p, now)
        px = bid * (1 - SLIP) if p["side"] == "long" else ask * (1 + SLIP)
        leave(s, now, p, px, p["qty"] * a.part, TAKER, a.why)
    elif a.cmd == "stop":
        p = find(s, a.id)
        bid, ask = quote(p["product"])
        if sign(p) * (a.price - p["stop"]) <= 0:
            raise Refused("a stop only moves toward less risk")
        if sign(p) * ((bid if p["side"] == "long" else ask) - a.price) <= 0:
            raise Refused("that stop is already through the market: use close")
        log(s, now, "stop", f"{p['product']} stop {p['stop']:g} to {a.price:g}: {a.why}", id=p["id"])
        p["stop"] = a.price
    elif a.cmd == "cancel":
        o = find(s, a.id, "orders")
        s["orders"].remove(o)
        log(s, now, "cancelled", f"{o['product']} order pulled: {a.why}", id=o["id"])

    marks = marks_for(s)
    eq = equity(s, marks)
    s["peak"] = max(s["peak"], eq)
    s["equity"][-1] = [now, round(eq, 2)]
    s["marks"], s["stats"] = marks, stats(s, eq)
    save(s)
    print(json.dumps({"stats": s["stats"], "positions": s["positions"], "orders": s["orders"],
                      "marks": marks, "latest": s["journal"][-5:]}, indent=1))


if __name__ == "__main__":
    try:
        main()
    except Refused as e:
        sys.exit(f"REFUSED: {e}")
