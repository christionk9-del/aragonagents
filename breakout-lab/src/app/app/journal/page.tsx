"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Journal = { id: string; title: string; body: string; tradeId?: string | null };
type Checklist = { id: string; title: string; items: Array<{ id: string; label: string; done: boolean }> };

export default function JournalPage() {
  const [journals, setJournals] = useState<Journal[]>([]);
  const [checklists, setChecklists] = useState<Checklist[]>([]);

  async function refresh() {
    const [j, c] = await Promise.all([
      api<{ journals: Journal[] }>("/api/journals"),
      api<{ checklists: Checklist[] }>("/api/checklists"),
    ]);
    setJournals(j.journals);
    setChecklists(c.checklists);
  }

  useEffect(() => { refresh().catch(() => undefined); }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/api/journals", {
      method: "POST",
      body: JSON.stringify({ title: form.get("title"), body: form.get("body"), tradeId: form.get("tradeId") }),
    });
    event.currentTarget.reset();
    await refresh();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Trade journal</h1>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 8 }}>
          <input className="field" name="title" placeholder="Title" required />
          <input className="field" name="tradeId" placeholder="Optional trade id, e.g. T1" />
          <textarea className="field" name="body" placeholder="What did you follow or skip, and why?" required />
          <button className="btn btn-primary" type="submit">Save journal entry</button>
        </form>
        {journals.map((j) => (
          <article key={j.id} className="panel" style={{ marginTop: 10 }}>
            <strong>{j.title}</strong>
            <p>{j.body}</p>
          </article>
        ))}
      </div>
      <div className="panel">
        <h2>Validation checklists</h2>
        {checklists.map((list) => (
          <div key={list.id} style={{ marginBottom: 12 }}>
            <strong>{list.title}</strong>
            {list.items.map((item) => (
              <label key={item.id} style={{ display: "block" }}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={async (e) => {
                    const items = list.items.map((it) => it.id === item.id ? { ...it, done: e.target.checked } : it);
                    await api(`/api/checklists/${list.id}`, { method: "PATCH", body: JSON.stringify({ items }) });
                    await refresh();
                  }}
                /> {item.label}
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
