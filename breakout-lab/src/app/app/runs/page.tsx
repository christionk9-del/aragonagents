"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Dataset = { id: string; name: string; instrument: string; timeframe: string; synthetic: boolean };
type Run = {
  id: string;
  name: string;
  fingerprint: string;
  splitLabel: string;
  notes: string;
  params: Record<string, unknown>;
  metrics: Record<string, number | null>;
  trades?: Array<Record<string, unknown>>;
  skipped?: Array<{ signalTime: string; reason: string }>;
};

export default function RunsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [selected, setSelected] = useState<Run | null>(null);
  const [error, setError] = useState("");

  async function refresh() {
    const [d, r] = await Promise.all([
      api<{ datasets: Dataset[] }>("/api/datasets"),
      api<{ runs: Run[] }>("/api/runs"),
    ]);
    setDatasets(d.datasets);
    setRuns(r.runs);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, []);

  async function onRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/runs", {
        method: "POST",
        body: JSON.stringify({
          datasetId: form.get("datasetId"),
          name: form.get("name"),
          compareAtr: form.get("compareAtr") === "on",
          params: {
            atrMultiplier: Number(form.get("atrMultiplier")),
            dailyStop: Number(form.get("dailyStop")),
            splitMode: form.get("splitMode"),
            inSampleFraction: Number(form.get("inSampleFraction")),
          },
        }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    }
  }

  async function openRun(id: string) {
    const data = await api<{ run: Run }>(`/api/runs/${id}`);
    setSelected(data.run);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Strategy runs</h1>
        <p className="warn">SIMULATION MODE. Defaults are experiments, not recommendations. Gaps can exceed $200 planned risk.</p>
        <form onSubmit={onRun} className="grid-2">
          <label>Dataset
            <select className="field" name="datasetId" required>
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.synthetic ? "(SYNTHETIC)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label>Run name<input className="field" name="name" defaultValue="Breakout experiment" /></label>
          <label>Initial ATR stop
            <select className="field" name="atrMultiplier" defaultValue="1">
              <option value="0.5">0.5 ATR</option>
              <option value="0.75">0.75 ATR</option>
              <option value="1">1.0 ATR</option>
              <option value="1.5">1.5 ATR</option>
            </select>
          </label>
          <label>Daily stop ($)<input className="field" name="dailyStop" type="number" defaultValue={600} /></label>
          <label>Split
            <select className="field" name="splitMode" defaultValue="full">
              <option value="full">Full sample</option>
              <option value="in_sample">In-sample</option>
              <option value="out_of_sample">Unseen out-of-sample</option>
            </select>
          </label>
          <label>In-sample fraction<input className="field" name="inSampleFraction" type="number" step="0.05" defaultValue={0.7} /></label>
          <label><input name="compareAtr" type="checkbox" /> Side-by-side 0.5 / 0.75 / 1.0 / 1.5 ATR comparison</label>
          <div style={{ alignSelf: "end" }}><button className="btn btn-primary" type="submit">Run simulation</button></div>
        </form>
        {error && <p style={{ color: "var(--red)" }}>{error}</p>}
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr><th>Run</th><th>Split</th><th>Net</th><th>Closed DD</th><th>MTM DD</th><th>Trades</th><th></th></tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id}>
                <td>{run.name}</td>
                <td>{run.splitLabel}</td>
                <td>${Number(run.metrics.netReturnDollars).toFixed(2)}</td>
                <td>${Number(run.metrics.closedTradeMaxDrawdown).toFixed(2)}</td>
                <td>${Number(run.metrics.mtmMaxDrawdown).toFixed(2)}</td>
                <td>{String(run.metrics.tradeCount)}</td>
                <td><button className="btn" onClick={() => openRun(run.id)}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="panel">
          <h2>{selected.name}</h2>
          <p className="muted">SHA-256 dataset fingerprint: {selected.fingerprint}</p>
          <p>Closed-trade max drawdown uses equity after closed trades only. Mark-to-market max drawdown includes open-trade marks at each bar close.</p>
          <div className="nav-row">
            <a className="btn" href={`/api/runs/${selected.id}/export?format=markdown`}>Markdown</a>
            <a className="btn" href={`/api/runs/${selected.id}/export?format=html`}>HTML</a>
            <a className="btn" href={`/api/runs/${selected.id}/export?format=json`}>JSON</a>
            <a className="btn" href={`/api/runs/${selected.id}/export?format=csv`}>Trade ledger CSV</a>
          </div>
          <h3>Skipped signals</h3>
          <ul>
            {(selected.skipped ?? []).map((s, i) => <li key={i}>{s.signalTime}: {s.reason}</li>)}
          </ul>
          <label>Run notes
            <textarea
              className="field"
              defaultValue={selected.notes}
              onBlur={async (e) => {
                await api(`/api/runs/${selected.id}`, { method: "PATCH", body: JSON.stringify({ notes: e.target.value }) });
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
