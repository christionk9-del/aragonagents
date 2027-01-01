"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";

const STEPS = [
  "Confirm you are in SIMULATION MODE. No broker is connected.",
  "Load the labeled synthetic MES 5-minute sample.",
  "Run the default 20/10 Donchian experiment with a 1.0 ATR initial stop.",
  "Review skipped signals, costs, and both drawdown measures.",
  "Freeze parameters, then run the unseen out-of-sample split.",
];

export default function WorkspacePage() {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [runs, setRuns] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    api<{ runs: Array<{ id: string; name: string }> }>("/api/runs")
      .then((data) => setRuns(data.runs.slice(0, 5)))
      .catch(() => undefined);
  }, []);

  async function loadSampleAndRun() {
    setMessage("Loading synthetic sample…");
    const csv = await fetch("/samples/SYNTHETIC_MES_5m.csv").then((r) => r.text());
    const imported = await api<{ dataset: { id: string } }>("/api/datasets", {
      method: "POST",
      body: JSON.stringify({
        name: "SYNTHETIC MES 5m guided sample",
        instrument: "MES",
        timeframe: "5m",
        timezone: "UTC",
        csv,
        synthetic: true,
      }),
    });
    const created = await api<{ runs: Array<{ id: string; name: string }> }>("/api/runs", {
      method: "POST",
      body: JSON.stringify({
        datasetId: imported.dataset.id,
        name: "Guided first experiment",
        params: { atrMultiplier: 1.0, splitMode: "full" },
      }),
    });
    setRuns(created.runs);
    setStep(3);
    setMessage("Guided run complete. Review metrics on the Runs page. Dataset is SYNTHETIC — NOT HISTORICAL MARKET DATA.");
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Guided first experiment</h1>
        <p className="warn">
          These are experiment defaults, not validated recommendations. Market gaps can exceed planned risk.
          Sample files are SYNTHETIC — NOT HISTORICAL MARKET DATA.
        </p>
        <ol>
          {STEPS.map((text, idx) => (
            <li key={text} style={{ marginBottom: 6, color: idx === step ? "var(--amber-2)" : "var(--muted)" }}>
              {text}
            </li>
          ))}
        </ol>
        <div className="nav-row">
          <button className="btn" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>Next step</button>
          <button className="btn btn-primary" onClick={loadSampleAndRun}>Run guided synthetic experiment</button>
          <Link className="btn" href="/app/datasets">Import my CSV</Link>
        </div>
        {message && <p>{message}</p>}
      </div>
      <div className="panel">
        <h2>Recent runs</h2>
        {runs.length === 0 && <p className="muted">No runs yet.</p>}
        <ul>
          {runs.map((run) => (
            <li key={run.id}><Link href={`/app/runs?id=${run.id}`}>{run.name}</Link></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
