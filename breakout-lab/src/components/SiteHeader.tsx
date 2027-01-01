import Link from "next/link";
import { SimulationBadge } from "./SimulationBadge";

export function SiteHeader() {
  return (
    <header style={{ borderBottom: "1px solid var(--line)", background: "#0a1016" }}>
      <div className="shell" style={{ padding: "14px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div className="muted" style={{ fontSize: 12, letterSpacing: "0.12em" }}>
              ARAGON TRADING AGENTS
            </div>
            <Link href="/" style={{ color: "var(--text)", textDecoration: "none", fontWeight: 800, fontSize: 22 }}>
              ARAGON Breakout Lab
            </Link>
          </div>
          <nav className="nav-row">
            <Link className="btn" href="/#features">Features</Link>
            <Link className="btn" href="/#faq">FAQ</Link>
            <Link className="btn" href="/login">Sign in</Link>
            <Link className="btn btn-primary" href="/register">Create account</Link>
          </nav>
        </div>
        <div style={{ marginTop: 10 }}><SimulationBadge /></div>
      </div>
    </header>
  );
}
