"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export default function SettingsPage() {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Account and data</h1>
        <p>Export a JSON or ZIP copy of your datasets, runs, journals, alerts, and settings.</p>
        <div className="nav-row">
          <a className="btn" href="/api/account/export?format=json">Export JSON</a>
          <a className="btn" href="/api/account/export">Export ZIP</a>
        </div>
      </div>
      <div className="panel">
        <h2>Delete account and data</h2>
        <p>This permanently removes your user record and all owned lab data.</p>
        <input className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder='Type DELETE to confirm' />
        <button
          className="btn"
          style={{ marginTop: 8 }}
          onClick={async () => {
            try {
              await api("/api/account/delete", { method: "POST", body: JSON.stringify({ confirm }) });
              router.push("/");
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Delete failed");
            }
          }}
        >
          Delete account
        </button>
        {message && <p>{message}</p>}
      </div>
    </div>
  );
}
