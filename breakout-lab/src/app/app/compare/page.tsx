"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Run = { id: string; name: string; metrics: Record<string, number | null>; params: Record<string, unknown> };

export default function ComparePage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [comparison, setComparison] = useState<Run[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ runs: Run[] }>("/api/runs").then((d) => setRuns(d.runs)).catch((e) => setError(e.message));
  }, []);

  async function compare() {
    try {
      const data = await api<{ comparison: Run[] }>("/api/compare", {
        method: "POST",
        body: JSON.stringify({ runIds: picked }),
      });
      setComparison(data.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compare failed");
    }
  }

  return (
    <div className="panel">
      <h1 style={{ marginTop: 0 }}>Run comparison</h1>
      <p className="muted">Compare ATR stops, 5m vs 15m, or in-sample vs unseen out-of-sample. Metrics below are simulation outputs only.</p>
      <div style={{ display: "grid", gap: 6 }}>
        {runs.map((run) => (
          <label key={run.id}>
            <input
              type="checkbox"
              checked={picked.includes(run.id)}
              onChange={(e) => setPicked((cur) => e.target.checked ? [...cur, run.id] : cur.filter((id) => id !== run.id))}
            />{" "}
            {run.name}
          </label>
        ))}
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={compare}>Compare selected runs</button>
      {error && <p style={{ color: "var(--red)" }}>{error}</p>}
      {comparison.length > 0 && (
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Run</th><th>ATR</th><th>Net $</th><th>Net %</th><th>Closed DD</th><th>MTM DD</th>
                <th>Win rate</th><th>Exp. R</th><th>PF</th><th>Costs</th><th>Skipped</th><th>Trades</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((run) => (
                <tr key={run.id}>
                  <td>{run.name}</td>
                  <td>{String(run.params.atrMultiplier)}</td>
                  <td>${Number(run.metrics.netReturnDollars).toFixed(2)}</td>
                  <td>{(Number(run.metrics.netReturnPct) * 100).toFixed(2)}%</td>
                  <td>${Number(run.metrics.closedTradeMaxDrawdown).toFixed(2)}</td>
                  <td>${Number(run.metrics.mtmMaxDrawdown).toFixed(2)}</td>
                  <td>{(Number(run.metrics.winRate) * 100).toFixed(1)}%</td>
                  <td>{Number(run.metrics.expectancyR).toFixed(2)}</td>
                  <td>{run.metrics.profitFactor == null ? "n/a" : Number(run.metrics.profitFactor).toFixed(2)}</td>
                  <td>${Number(run.metrics.totalModeledCosts).toFixed(2)}</td>
                  <td>{String(run.metrics.skippedSignals)}</td>
                  <td>{String(run.metrics.tradeCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Closed-trade max drawdown is measured after trades close. Mark-to-market max drawdown includes open positions marked at each bar close.</p>
        </div>
      )}
    </div>
  );
}
