import type { EquityPoint, RunMetrics, Trade } from "./types";

function maxDrawdown(values: number[]): { abs: number; pct: number } {
  let peak = values[0] ?? 0;
  let maxAbs = 0;
  let maxPct = 0;
  for (const v of values) {
    if (v > peak) peak = v;
    const dd = peak - v;
    if (dd > maxAbs) {
      maxAbs = dd;
      maxPct = peak === 0 ? 0 : dd / peak;
    }
  }
  return { abs: maxAbs, pct: maxPct };
}

export function computeMetrics(
  startingEquity: number,
  trades: Trade[],
  equityCurve: EquityPoint[],
  skippedCount: number,
): RunMetrics {
  const endingEquity =
    equityCurve.length > 0 ? equityCurve[equityCurve.length - 1].equity : startingEquity;
  const netReturnDollars = endingEquity - startingEquity;
  const closedEquity = [startingEquity];
  let cash = startingEquity;
  for (const t of trades) {
    cash += t.netPnl;
    closedEquity.push(cash);
  }
  const closedDd = maxDrawdown(closedEquity);
  const mtmDd = maxDrawdown(
    equityCurve.length > 0 ? equityCurve.map((p) => p.equity) : [startingEquity],
  );
  const wins = trades.filter((t) => t.netPnl > 0);
  const losses = trades.filter((t) => t.netPnl <= 0);
  const grossWin = wins.reduce((s, t) => s + t.netPnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.netPnl, 0));
  const totalFees = trades.reduce((s, t) => s + t.fees, 0);
  const totalSlippage = trades.reduce((s, t) => s + t.slippageCost, 0);
  const expectancyR =
    trades.length === 0 ? 0 : trades.reduce((s, t) => s + t.rMultiple, 0) / trades.length;

  return {
    startingEquity,
    endingEquity,
    netReturnDollars,
    netReturnPct: startingEquity === 0 ? 0 : netReturnDollars / startingEquity,
    closedTradeMaxDrawdown: closedDd.abs,
    closedTradeMaxDrawdownPct: closedDd.pct,
    mtmMaxDrawdown: mtmDd.abs,
    mtmMaxDrawdownPct: mtmDd.pct,
    winRate: trades.length === 0 ? 0 : wins.length / trades.length,
    expectancyR,
    profitFactor: grossLoss === 0 ? (grossWin > 0 ? null : 0) : grossWin / grossLoss,
    totalFees,
    totalSlippage,
    totalModeledCosts: totalFees + totalSlippage,
    skippedSignals: skippedCount,
    tradeCount: trades.length,
    wins: wins.length,
    losses: losses.length,
  };
}
