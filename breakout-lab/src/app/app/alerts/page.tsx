"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Alert = { id: string; instrument: string; timeframe: string; side: string; signalTime: string; message: string };
type Approval = { id: string; status: string; signal: { tradeId?: string; side?: string; signalTime?: string } };

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [note, setNote] = useState("");

  async function refresh() {
    const [a, p] = await Promise.all([
      api<{ alerts: Alert[] }>("/api/alerts"),
      api<{ approvals: Approval[] }>("/api/approvals"),
    ]);
    setAlerts(a.alerts);
    setApprovals(p.approvals);
  }

  useEffect(() => { refresh().catch(() => undefined); }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await api<{ duplicate: boolean }>("/api/alerts", {
      method: "POST",
      body: JSON.stringify({
        instrument: form.get("instrument"),
        timeframe: form.get("timeframe"),
        side: form.get("side"),
        signalTime: form.get("signalTime"),
        message: form.get("message"),
      }),
    });
    setNote(result.duplicate ? "Duplicate alert detected. Existing record kept; no second log was created." : "Alert logged.");
    await refresh();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Alert log</h1>
        <p className="muted">Duplicate protection keys instrument, timeframe, side, signal time, and preset.</p>
        <form onSubmit={onSubmit} className="grid-2">
          <input className="field" name="instrument" defaultValue="MES" />
          <input className="field" name="timeframe" defaultValue="5m" />
          <input className="field" name="side" defaultValue="long" />
          <input className="field" name="signalTime" defaultValue="2024-01-08T15:00:00.000Z" />
          <input className="field" name="message" defaultValue="Manual discipline log" />
          <button className="btn btn-primary" type="submit">Log alert</button>
        </form>
        {note && <p>{note}</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Contract</th><th>Side</th><th>Message</th></tr></thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}><td>{a.signalTime}</td><td>{a.instrument} {a.timeframe}</td><td>{a.side}</td><td>{a.message}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="panel">
        <h2>Simulated approval queue</h2>
        <p className="muted">Approve or reject simulated signals. This never submits a broker order.</p>
        {approvals.map((item) => (
          <div key={item.id} className="nav-row" style={{ marginBottom: 8 }}>
            <span>{item.signal.tradeId} {item.signal.side} {item.signal.signalTime} · {item.status}</span>
            {item.status === "pending" && (
              <>
                <button className="btn" onClick={async () => { await api(`/api/approvals/${item.id}`, { method: "POST", body: JSON.stringify({ status: "approved" }) }); await refresh(); }}>Approve</button>
                <button className="btn" onClick={async () => { await api(`/api/approvals/${item.id}`, { method: "POST", body: JSON.stringify({ status: "rejected", reason: "Discipline reject" }) }); await refresh(); }}>Reject</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
