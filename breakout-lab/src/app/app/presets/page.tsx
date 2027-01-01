"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Preset = { id: string; name: string; params: Record<string, unknown> };

export default function PresetsPage() {
  const [presets, setPresets] = useState<Preset[]>([]);

  async function refresh() {
    const data = await api<{ presets: Preset[] }>("/api/presets");
    setPresets(data.presets);
  }

  useEffect(() => { refresh().catch(() => undefined); }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/api/presets", {
      method: "POST",
      body: JSON.stringify({
        name: form.get("name"),
        params: {
          instrument: form.get("instrument"),
          timeframe: form.get("timeframe"),
          atrMultiplier: Number(form.get("atrMultiplier")),
          dailyStop: Number(form.get("dailyStop")),
        },
      }),
    });
    await refresh();
  }

  return (
    <div className="panel">
      <h1 style={{ marginTop: 0 }}>Saved strategy presets</h1>
      <form onSubmit={onSubmit} className="grid-2">
        <input className="field" name="name" defaultValue="Default Turtle experiment" />
        <input className="field" name="instrument" defaultValue="MES" />
        <input className="field" name="timeframe" defaultValue="5m" />
        <input className="field" name="atrMultiplier" defaultValue="1" />
        <input className="field" name="dailyStop" defaultValue="600" />
        <button className="btn btn-primary" type="submit">Save preset</button>
      </form>
      <ul>
        {presets.map((p) => <li key={p.id}>{p.name} · ATR {String(p.params.atrMultiplier)}</li>)}
      </ul>
    </div>
  );
}
