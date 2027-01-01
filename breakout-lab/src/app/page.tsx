import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { INSTRUMENT_ORDER, INSTRUMENTS } from "@/lib/instruments";
import { buildLandingPreview } from "@/lib/preview";

export default function HomePage() {
  const preview = buildLandingPreview();
  const m = preview.metrics;
  return (
    <main>
      <SiteHeader />
      <section className="shell" style={{ padding: "36px 0 20px" }}>
        <p className="badge">SYNTHETIC PREVIEW — NOT HISTORICAL MARKET DATA</p>
        <h1 style={{ fontSize: "clamp(28px, 5vw, 48px)", lineHeight: 1.1, margin: "16px 0" }}>
          Test intraday Turtle breakouts with risk rules you can audit.
        </h1>
        <p className="muted" style={{ maxWidth: 760, fontSize: 18 }}>
          ARAGON Breakout Lab is a research and paper-trading workspace. It helps you import OHLC
          bars, apply Donchian breakout rules, size whole contracts to a planned risk ceiling, and
          review results. It does not promise profits, and it never connects to a broker.
        </p>
        <div className="nav-row" style={{ marginTop: 18 }}>
          <Link className="btn btn-primary" href="/register">Start test-mode checkout</Link>
          <Link className="btn" href="#preview">See the workspace preview</Link>
        </div>
        <p className="warn" style={{ marginTop: 18 }}>
          Experiment defaults: $10,000 simulated account, $200 planned risk ceiling including modeled
          costs, editable $600 daily stop. These are not validated recommendations. Market gaps can
          exceed planned risk.
        </p>
      </section>

      <section id="preview" className="shell" style={{ padding: "12px 0 28px" }}>
        <div className="panel">
          <div className="nav-row" style={{ justifyContent: "space-between" }}>
            <strong>Workspace preview — actual engine output on a synthetic MES 5m file</strong>
            <span className="badge">{preview.label}</span>
          </div>
          <p className="muted">
            {preview.bars} synthetic bars. These figures describe this sample file only. They are not
            historical performance and not a forecast.
          </p>
          <div className="grid-3" style={{ marginTop: 12 }}>
            <Metric label="Net return" value={`$${m.netReturnDollars.toFixed(2)} (${(m.netReturnPct * 100).toFixed(2)}%)`} />
            <Metric label="Closed-trade max DD" value={`$${m.closedTradeMaxDrawdown.toFixed(2)}`} />
            <Metric label="MTM max DD" value={`$${m.mtmMaxDrawdown.toFixed(2)}`} />
            <Metric label="Win rate" value={`${(m.winRate * 100).toFixed(1)}%`} />
            <Metric label="Expectancy" value={`${m.expectancyR.toFixed(2)} R`} />
            <Metric label="Trades / skipped" value={`${m.tradeCount} / ${m.skippedSignals}`} />
          </div>
          <div className="table-wrap" style={{ marginTop: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Trade</th><th>Side</th><th>Contracts</th><th>Net P&amp;L</th><th>Exit</th>
                </tr>
              </thead>
              <tbody>
                {preview.trades.map((t) => (
                  <tr key={t.id}>
                    <td>{t.id}</td><td>{t.side}</td><td>{t.contracts}</td>
                    <td>${t.netPnl.toFixed(2)}</td><td>{t.exitReason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="features" className="shell" style={{ padding: "8px 0 28px" }}>
        <h2>What the lab actually does</h2>
        <div className="grid-2">
          <Feature title="Exact breakout rules" body="Close beyond the prior 20-bar Donchian channel, excluding the signal bar. Fill at the next bar open with modeled slippage. Trail a 10-bar channel. Stops only tighten." />
          <Feature title="Risk discipline" body="Whole-contract sizing so planned risk plus modeled fees and slippage stays at or under $200. Skip and log the signal when one contract is too large. Daily stop locks new entries." />
          <Feature title="Honest comparison" body="Compare 0.5 / 0.75 / 1.0 / 1.5 ATR stops, 5m vs 15m, and in-sample vs unseen out-of-sample splits. Closed-trade and mark-to-market drawdowns are shown separately." />
          <Feature title="Reproducible records" body="Each run stores a full parameter snapshot and a SHA-256 dataset fingerprint. Export Markdown, HTML, JSON reports and CSV ledgers." />
        </div>
      </section>

      <section className="shell" style={{ padding: "8px 0 28px" }}>
        <h2>Supported contracts</h2>
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Symbol</th><th>Market</th><th>Tick</th><th>Tick value</th><th>Point value</th><th>Quote units</th>
              </tr>
            </thead>
            <tbody>
              {INSTRUMENT_ORDER.map((symbol) => {
                const spec = INSTRUMENTS[symbol];
                return (
                  <tr key={symbol}>
                    <td>{spec.symbol}</td>
                    <td>{spec.name}</td>
                    <td>{spec.tickSize}</td>
                    <td>${spec.tickValue}</td>
                    <td>${spec.pointValue}</td>
                    <td>{spec.quoteUnits}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section id="faq" className="shell" style={{ padding: "8px 0 28px" }}>
        <h2>FAQ and limitations</h2>
        <div className="grid-2">
          <Feature title="Is this a trading signal service?" body="No. It is a testing and execution-discipline workspace. You supply the data. The lab does not send orders." />
          <Feature title="Are results historical proof?" body="No. Bundled samples are synthetic. Imported CSVs are user-supplied. The product does not invent backtest marketing claims." />
          <Feature title="Can I connect a broker later?" body="Any future broker connection would require a separate explicit approval step. This MVP has no broker connection." />
          <Feature title="How does checkout work?" body="Checkout is test mode. Without Stripe test keys, the built-in sandbox grants access without collecting a payment. Live charges stay disabled until the owner enables them." />
        </div>
      </section>

      <footer className="shell" style={{ padding: "12px 0 40px" }}>
        <p className="muted">
          ARAGON Trading Agents · ARAGON Breakout Lab · Simulation only · Futures trading involves
          substantial risk of loss and is not suitable for every person.
        </p>
      </footer>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel">
      <div className="muted" style={{ fontSize: 12 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-geist-mono), monospace", fontSize: 20, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel">
      <strong>{title}</strong>
      <p className="muted">{body}</p>
    </div>
  );
}
