import { INSTRUMENT_ORDER } from "@/lib/instruments";

const DOCS = [
  ["beginner-guide", "Beginner Guide"],
  ["strategy-rulebook", "Strategy Rulebook"],
  ["risk-sizing-worksheet", "Risk-Sizing Worksheet"],
  ["troubleshooting", "Troubleshooting Guide"],
  ["testing-plan", "Structured Testing Plan"],
];

export default function DocsPage() {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>Customer documentation</h1>
        <p className="muted">Downloadable inside the app and stored in docs/customer.</p>
        <div className="nav-row">
          {DOCS.map(([slug, label]) => (
            <a key={slug} className="btn" href={`/api/docs/${slug}`}>{label}</a>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2>Sample synthetic OHLC CSVs</h2>
        <p className="warn">SYNTHETIC — NOT HISTORICAL MARKET DATA. Filenames, headers, and this page all carry that label.</p>
        <div className="nav-row">
          {INSTRUMENT_ORDER.flatMap((symbol) =>
            (["5m", "15m"] as const).map((tf) => (
              <a key={`${symbol}-${tf}`} className="btn" href={`/samples/SYNTHETIC_${symbol}_${tf}.csv`}>
                SYNTHETIC_{symbol}_{tf}.csv
              </a>
            )),
          )}
        </div>
      </div>
    </div>
  );
}
