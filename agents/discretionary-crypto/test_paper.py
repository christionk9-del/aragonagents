"""Offline checks of the paper broker: python3 -m unittest test_paper"""
import unittest

import paper as p


def bar(t, o, h, l, c):
    return {"t": t, "open": o, "high": h, "low": l, "close": c, "volume": 1}


def order(s, side="long", entry=100, stop=92, target=130, risk=0.01, fee=p.TAKER, **kw):
    unit, _ = p.plan(side, entry, stop, target, fee)
    qty = p.size(s, p.START_EQUITY, entry, unit, risk)
    o = {"id": s["next_id"], "product": "X-USD", "side": side, "qty": qty, "entry": entry, "stop": stop,
         "target": target, "setup": "t", "thesis": "", "wrong_if": "", "against": "",
         "risk_cash": qty * unit, **kw}
    s["next_id"] += 1
    return o


class Broker(unittest.TestCase):
    def setUp(self):
        self.s = p.new_state(0)

    def hold(self, **kw):
        o = order(self.s, **kw)
        p.enter(self.s, 0, o, o["entry"], p.TAKER)

    def test_stop_costs_one_r_with_fees(self):
        self.hold()
        p.replay(self.s, {"X-USD": [bar(0, 100, 101, 91, 95)]}, 60)
        self.assertAlmostEqual(self.s["trades"][0]["r"], -1, places=3)
        self.assertAlmostEqual(self.s["realized"], -100, places=1)

    def test_short_stop_costs_about_one_r(self):
        self.hold(side="short", stop=108, target=70)
        p.replay(self.s, {"X-USD": [bar(0, 100, 109, 99, 105)]}, 60)
        self.assertAlmostEqual(self.s["trades"][0]["r"], -1, places=3)

    def test_stop_wins_when_bar_touches_both(self):
        self.hold()
        p.replay(self.s, {"X-USD": [bar(0, 100, 140, 90, 120)]}, 60)
        self.assertEqual(self.s["trades"][0]["exits"][0]["why"], "stop")

    def test_gap_fills_worse_than_stop(self):
        self.hold()
        p.replay(self.s, {"X-USD": [bar(0, 80, 85, 79, 84)]}, 60)
        self.assertLess(self.s["trades"][0]["r"], -2)

    def test_target_must_trade_through(self):
        self.hold()
        p.replay(self.s, {"X-USD": [bar(0, 120, 130, 119, 129)]}, 60)
        self.assertFalse(self.s["trades"])
        p.replay(self.s, {"X-USD": [bar(60, 129, 131, 128, 130)]}, 120)
        self.assertGreater(self.s["trades"][0]["r"], 2)

    def test_waiting_orders(self):
        self.s["orders"] = [order(self.s, type="stop", placed=0, expires=600)]
        p.replay(self.s, {"X-USD": [bar(0, 97, 99, 96, 98)]}, 60)
        self.assertFalse(self.s["positions"])
        p.replay(self.s, {"X-USD": [bar(60, 103, 104, 102, 103)]}, 120)
        pos = self.s["positions"][0]
        self.assertAlmostEqual(pos["entry"], 103 * (1 + p.SLIP))
        self.assertLessEqual(p.risk_at_stop(pos) + pos["fees"], pos["risk_cash"] + 1e-6)

    def test_limit_needs_trade_through_and_expires(self):
        self.s["orders"] = [order(self.s, fee=p.MAKER, type="limit", placed=0, expires=120)]
        p.replay(self.s, {"X-USD": [bar(0, 103, 104, 100, 102)]}, 60)
        self.assertEqual(len(self.s["orders"]), 1)
        p.replay(self.s, {}, 180)
        self.assertEqual((self.s["orders"], self.s["positions"]), ([], []))

    def test_order_ignores_bars_before_it_was_placed(self):
        self.s["orders"] = [order(self.s, type="stop", placed=120, expires=600)]
        p.replay(self.s, {"X-USD": [bar(60, 103, 104, 102, 103)]}, 120)
        self.assertEqual(len(self.s["orders"]), 1)

    def test_plan_refusals(self):
        for args in [("long", 100, 98, 130), ("long", 100, 92, 110), ("long", 100, 105, 130),
                     ("short", 100, 92, 130)]:
            with self.assertRaises(p.Refused, msg=args):
                p.plan(*args)

    def test_account_limits(self):
        unit, _ = p.plan("long", 100, 92, 130)
        for eq, risk in [(9790, .005), (10000, .02)]:
            with self.assertRaises(p.Refused):
                p.size(self.s, eq, 100, unit, risk)
        self.s["day_equity"] = 9000
        self.assertAlmostEqual(p.size(self.s, 9400, 100, unit, .01) * unit, 47)
        with self.assertRaises(p.Refused):
            p.size(self.s, 9000, 100, unit, .005)

    def test_open_risk_limit(self):
        unit, _ = p.plan("long", 100, 80, 190)
        for _ in range(3):
            self.hold(stop=80, target=190, risk=.0099)
        with self.assertRaises(p.Refused):
            p.size(self.s, 10000, 100, unit, .01)

    def test_partial_exit_adds_up(self):
        self.hold()
        pos = self.s["positions"][0]
        p.leave(self.s, 60, pos, 120, pos["qty"] / 2, p.TAKER, "trim")
        self.assertEqual(len(self.s["positions"]), 1)
        p.leave(self.s, 120, pos, 125, pos["qty"], p.TAKER, "done")
        self.assertAlmostEqual(self.s["realized"], self.s["trades"][0]["net"])


if __name__ == "__main__":
    unittest.main()
