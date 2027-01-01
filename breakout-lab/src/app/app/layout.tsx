"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SimulationBadge } from "@/components/SimulationBadge";
import { api } from "@/lib/client";

const LINKS = [
  ["/app", "Workspace"],
  ["/app/datasets", "Datasets"],
  ["/app/runs", "Runs"],
  ["/app/presets", "Presets"],
  ["/app/compare", "Compare"],
  ["/app/alerts", "Alerts"],
  ["/app/journal", "Journal"],
  ["/app/docs", "Docs"],
  ["/app/settings", "Settings"],
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    api<{ displayName: string; activeAccess: boolean }>("/api/auth/me")
      .then((me) => {
        if (!me.activeAccess) router.push("/checkout");
        else setName(me.displayName);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  return (
    <div>
      <header style={{ borderBottom: "1px solid var(--line)", background: "#0a1016" }}>
        <div className="shell" style={{ padding: "12px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div className="muted" style={{ fontSize: 12 }}>ARAGON TRADING AGENTS</div>
              <strong>ARAGON Breakout Lab</strong>
              {name && <span className="muted"> · {name}</span>}
            </div>
            <button
              className="btn"
              onClick={async () => {
                await api("/api/auth/logout", { method: "POST" });
                router.push("/");
              }}
            >
              Sign out
            </button>
          </div>
          <div style={{ marginTop: 8 }}><SimulationBadge /></div>
          <nav className="nav-row">
            {LINKS.map(([href, label]) => (
              <Link key={href} className="btn" href={href} style={{ borderColor: pathname === href ? "#8a6a2a" : undefined }}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="shell" style={{ padding: "18px 0 40px" }}>{children}</div>
    </div>
  );
}
