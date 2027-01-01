"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { INSTRUMENT_ORDER, INSTRUMENTS, type InstrumentSymbol } from "@/lib/instruments";

type Dataset = {
  id: string;
  name: string;
  instrument: string;
  timeframe: string;
  fingerprint: string;
  barCount: number;
  missingBarCount: number;
  synthetic: boolean;
  warningsJson?: string;
  warnings?: string[];
};

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [instrument, setInstrument] = useState<InstrumentSymbol>("MES");
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const spec = INSTRUMENTS[instrument];

  async function refresh() {
    const data = await api<{ datasets: Dataset[] }>("/api/datasets");
    setDatasets(data.datasets);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const file = form.get("file") as File | null;
    if (!file) return;
    const csv = await file.text();
    try {
      const result = await api<{ dataset: Dataset & { warnings: string[] } }>("/api/datasets", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          instrument,
          timeframe: form.get("timeframe"),
          timezone: form.get("timezone"),
          csv,
        }),
      });
      setWarnings(result.dataset.warnings ?? []);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Historical OHLC CSV import</h1>
        <p className="muted">
          TradingView: open the chart, set the contract and 5m or 15m timeframe, use Export chart data,
          and keep time, open, high, low, close. Confirm the export timezone. This lab does not access
          TradingView accounts or change account settings.
        </p>
        <form onSubmit={onSubmit} className="grid-2">
          <label>Dataset name<input className="field" name="name" defaultValue="Imported OHLC" /></label>
          <label>Contract
            <select className="field" value={instrument} onChange={(e) => setInstrument(e.target.value as InstrumentSymbol)}>
              {INSTRUMENT_ORDER.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Timeframe
            <select className="field" name="timeframe" defaultValue="5m">
              <option value="5m">5-minute (5m)</option>
              <option value="15m">15-minute (15m)</option>
            </select>
          </label>
          <label>Assumed timezone if timestamps have no offset
            <input className="field" name="timezone" defaultValue="America/Chicago" />
          </label>
          <label>CSV file<input className="field" name="file" type="file" accept=".csv,text/csv" required /></label>
          <div style={{ alignSelf: "end" }}><button className="btn btn-primary" type="submit">Import CSV</button></div>
        </form>
        <div className="warn" style={{ marginTop: 12 }}>
          {spec.symbol}: tick {spec.tickSize} {spec.quoteUnits} = ${spec.tickValue}; point value ${spec.pointValue}.
          Modeled commission ${spec.commissionPerSide}/side, default slippage {spec.defaultSlippageTicks} tick.
          Rollover: {spec.rollover}
        </div>
        {error && <p style={{ color: "var(--red)" }}>{error}</p>}
        {warnings.map((w) => <p key={w} className="warn">{w}</p>)}
      </div>
      <div className="panel table-wrap">
        <h2>Your datasets</h2>
        <table>
          <thead>
            <tr><th>Name</th><th>Contract</th><th>Bars</th><th>Missing</th><th>Fingerprint</th><th>Label</th></tr>
          </thead>
          <tbody>
            {datasets.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>{d.instrument} {d.timeframe}</td>
                <td>{d.barCount}</td>
                <td>{d.missingBarCount}</td>
                <td style={{ fontFamily: "monospace", fontSize: 11 }}>{d.fingerprint.slice(0, 16)}…</td>
                <td>{d.synthetic ? "SYNTHETIC — NOT HISTORICAL MARKET DATA" : "User-supplied"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
