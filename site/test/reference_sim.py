"""Reference simulator in Python. sim.js must match it exactly (test/sim.test.mjs).
    python site/test/reference_sim.py    rewrites test/expected.json after a rule or data change
One path = 252 trading days of back-to-back accounts: when an account fails, expires or is
finished, a new evaluation is bought the next day. Money is relative to the starting balance."""
import json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
load = lambda f: json.load(open(os.path.join(HERE, "..", "data", f)))
DAYS, PATHS, BLOCK, MONTH = 252, 3000, 20, 21


def bootstrap(n, paths=PATHS, days=DAYS, block=BLOCK, seed=1):
    """Random 20-day blocks of consecutive real days, so winning and losing streaks survive."""
    starts = np.random.default_rng(seed).integers(0, n - block + 1, size=(paths, -(-days // block)))
    return (starts[:, :, None] + np.arange(block)).reshape(paths, -1)[:, :days]


def simulate(strategy, f, contracts=1, edge=1.0, daily_stop=None, idx=None, funded_contracts=None):
    """edge: 1 = backtest, 0.5 = half the average daily profit, 0 = no edge. funded_contracts: size once funded."""
    pnl = np.array([d["pnl"] for d in strategy["days"]]); low = np.array([d["low"] for d in strategy["days"]])
    shift = (edge - 1) * pnl.mean()
    def sized(c):
        X, W = c * (pnl + shift), c * (low + min(shift, 0))
        if daily_stop:                                        # your own stop for the day
            X = np.where(W <= -daily_stop, -daily_stop, X); W = np.maximum(W, -daily_stop)
        return X, W
    (X, W), (XF, WF) = sized(contracts), sized(funded_contracts or contracts)
    idx = bootstrap(len(pnl)) if idx is None else idx
    n = len(idx); z = lambda: np.zeros(n)
    bal, peak, age, wins, best, since, base, npay = (z() for _ in range(8))
    funded, paid_once = np.zeros(n, bool), np.zeros(n, bool)
    cost, paid = z() + f["fee"], z()
    nfunded = lost = 0
    first, pass_day, pay_day = z(), np.full(n, np.nan), np.full(n, np.nan)
    eq = np.zeros((n, idx.shape[1]))
    trail = f["drawdown_type"] == "eod_trailing"
    for t in range(idx.shape[1]):
        i = idx[:, t]; x, w = np.where(funded, XF[i], X[i]), np.where(funded, WF[i], W[i])
        if t % MONTH == 0:
            cost += f["monthly_tools"]
        if f["monthly"]:
            cost += np.where(~funded & (age > 0) & (age % MONTH == 0), f["fee"], 0)
        floor = np.minimum(peak - f["drawdown"], f["drawdown_lock"]) if trail else np.full(n, -float(f["drawdown"]))
        if f["floor_after_payout"] is not None:
            floor = np.where(paid_once, f["floor_after_payout"], floor)
        # end-of-day trailing accounts are judged on the close, static ones also during the day
        fail = (bal + (x if trail else np.minimum(x, w))) <= floor + 1e-6   # an exact hit fails, whatever the rounding
        if f["daily_loss_fail"]:
            fail |= np.minimum(x, w) <= -f["daily_loss_fail"]
        bal = bal + x; peak = np.maximum(peak, bal); age += 1; since += 1
        best = np.maximum(best, x); wins += x >= max(f["payout_win_day_min"], .01)
        ok = ~funded & ~fail & (bal >= f["target"]) & (age >= f["eval_min_days"])
        if f["eval_best_day"]:
            ok &= best <= f["eval_best_day"] * bal
        expired = ~funded & ~fail & ~ok & (age >= (f["eval_max_days"] or 1e9))
        first = np.where((first == 0) & ~funded & (fail | expired), 2, np.where((first == 0) & ok, 1, first))
        pass_day = np.where(ok & np.isnan(pass_day), t + 1, pass_day)
        amt = np.minimum((bal - np.where(f["keep_buffer"], f["keep_buffer"], 0)) * f["payout_share"], f["payout_cap"] or 1e12)
        pay = funded & ~fail & (wins >= f["payout_win_days"]) & (since >= f["payout_every_days"]) & (amt >= f["payout_min"])
        if f["payout_best_day"]:
            pay &= best <= f["payout_best_day"] * (bal - base)
        paid += np.where(pay, amt * f["split"], 0); pay_day = np.where(pay & np.isnan(pay_day), t + 1, pay_day)
        bal = np.where(pay, bal - amt, bal); base = np.where(pay, bal, base); npay += pay; paid_once |= pay
        for a in (wins, best, since):
            a[pay] = 0
        done = pay & (npay >= (f["max_payouts"] or 1e9))
        cost += np.where(ok, f["activation"], 0) + np.where(fail | expired | done, f["fee"], 0)
        nfunded += ok.sum(); lost += (funded & fail & ~paid_once).sum()
        reset = ok | fail | expired | done
        funded = np.where(ok, True, funded & ~(fail | done))
        for a in (bal, peak, age, wins, best, since, base, npay):
            a[reset] = 0
        paid_once[reset] = False
        eq[:, t] = paid - cost
    net = paid - cost
    med = lambda a: None if np.isnan(a).all() else float(np.nanmedian(a))
    return dict(first_try_pass=float((first == 1).mean()), first_try_fail=float((first == 2).mean()), median_pass_day=med(pass_day),
                any_payout=float((~np.isnan(pay_day)).mean()), median_first_payout_day=med(pay_day), avg_payouts=float(paid.mean()),
                avg_cost=float(cost.mean()), avg_net=float(net.mean()), median_net=float(np.median(net)), chance_of_loss=float((net < 0).mean()),
                lost_before_payout=float(lost / nfunded) if nfunded else None, roi=float(net.mean() / cost.mean()), net_p5=float(np.percentile(net, 5)), net_p95=float(np.percentile(net, 95))), eq


if __name__ == "__main__":
    strategies, firms, rows = load("strategies.json")["strategies"], load("firms.json")["firms"], []
    starts = np.random.default_rng(1).integers(0, 476 - BLOCK + 1, size=(600, -(-DAYS // BLOCK)))
    idx = (starts[:, :, None] + np.arange(BLOCK)).reshape(600, -1)[:, :DAYS]
    for s in strategies:
        assert len(s["days"]) == 476
        for f in firms:
            size, stop = (1, 700) if f["size"] == 25000 else (2, 1000)
            for edge in (1.0, .5, 0.0):
                r, _ = simulate(s, f, size, edge, stop, idx)
                rows.append(dict(strategy=s["id"], firm=f["id"], contracts=size, edge=edge, daily_stop=stop,
                                 expect={k: None if v is None else round(v, 6) for k, v in r.items()}))
    for f in firms:                                           # a different size once funded
        size, stop = (1, 700) if f["size"] == 25000 else (2, 1000)
        for funded in (3, 5) if size == 1 else (1, 5):
            for edge in (1.0, .5):
                r, _ = simulate(strategies[0], f, size, edge, stop, idx, funded)
                rows.append(dict(strategy=strategies[0]["id"], firm=f["id"], contracts=size, funded=funded, edge=edge, daily_stop=stop,
                                 expect={k: None if v is None else round(v, 6) for k, v in r.items()}))
    with open(os.path.join(HERE, "expected.json"), "w") as out:
        json.dump(dict(starts=starts.tolist(), rows=rows), out, separators=(",", ":"))
    print(len(rows), "rows written")
