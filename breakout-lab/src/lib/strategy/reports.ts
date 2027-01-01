import type { StrategyParams } from "../defaults";
import { EXPERIMENT_DISCLAIMER } from "../defaults";
import { getInstrument } from "../instruments";
import type { EngineResult } from "./types";

export type ReportInput = {
  runName: string;
  createdAt: string;
  datasetName: string;
  datasetFingerprint: string;
  synthetic: boolean;
  params: StrategyParams;
  result: EngineResult;
};

function money(n: number): string {
  return `$${n.toFixed(2)}`;
}

function pct(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}

export function buildJsonReport(input: ReportInput) {
  return {
    product: "ARAGON Breakout Lab",
    brand: "ARAGON Trading Agents",
    simulation: "SIMULATION ONLY — NO BROKER CONNECTION",
    disclaimer: EXPERIMENT_DISCLAIMER,
    datasetLabel: input.synthetic
      ? "SYNTHETIC — NOT HISTORICAL MARKET DATA"
      : "USER-SUPPLIED DATA — NOT VERIFIED BY ARAGON",
    runName: input.runName,
    createdAt: input.createdAt,
    datasetName: input.datasetName,
    datasetFingerprintSha256: input.datasetFingerprint,
    parameters: input.params,
    instrument: getInstrument(input.params.instrument),
    metrics: input.result.metrics,
    trades: input.result.trades,
    skipped: input.result.skipped,
    splitIndex: input.result.splitIndex,
  };
}

export function buildMarkdownReport(input: ReportInput): string {
  const m = input.result.metrics;
  const spec = getInstrument(input.params.instrument);
  const lines = [
    `# ARAGON Breakout Lab — Run Report`,
    ``,
    `**SIMULATION ONLY — NO BROKER CONNECTION**`,
    ``,
    input.synthetic
      ? `**SYNTHETIC — NOT HISTORICAL MARKET DATA**`
      : `User-supplied dataset. Not verified by ARAGON.`,
    ``,
    EXPERIMENT_DISCLAIMER,
    ``,
    `- Run: ${input.runName}`,
    `- Created: ${input.createdAt}`,
    `- Dataset: ${input.datasetName}`,
    `- SHA-256 fingerprint: \`${input.datasetFingerprint}\``,
    `- Instrument: ${spec.symbol} (${spec.name}, ${spec.exchange})`,
    `- Quote units: ${spec.quoteUnits}; tick ${spec.tickSize} = $${spec.tickValue}; point value $${spec.pointValue}`,
    `- Rollover assumption: ${spec.rollover}`,
    ``,
    `## Parameter snapshot`,
    ``,
    "```json",
    JSON.stringify(input.params, null, 2),
    "```",
    ``,
    `## Metrics`,
    ``,
    `- Net return: ${money(m.netReturnDollars)} (${pct(m.netReturnPct)})`,
    `- Closed-trade max drawdown: ${money(m.closedTradeMaxDrawdown)} (${pct(m.closedTradeMaxDrawdownPct)}) — peak-to-trough of equity after closed trades only`,
    `- Unrealized / mark-to-market max drawdown: ${money(m.mtmMaxDrawdown)} (${pct(m.mtmMaxDrawdownPct)}) — includes open-trade marks at each bar close`,
    `- Win rate: ${pct(m.winRate)}`,
    `- Expectancy: ${m.expectancyR.toFixed(3)} R`,
    `- Profit factor: ${m.profitFactor === null ? "n/a (no losing trades)" : m.profitFactor.toFixed(3)}`,
    `- Modeled fees: ${money(m.totalFees)}`,
    `- Modeled slippage: ${money(m.totalSlippage)}`,
    `- Total modeled costs: ${money(m.totalModeledCosts)}`,
    `- Skipped signals: ${m.skippedSignals}`,
    `- Trade count: ${m.tradeCount}`,
    ``,
    `## Trades`,
    ``,
  ];
  for (const t of input.result.trades) {
    lines.push(
      `- ${t.id} ${t.side} ${t.contracts} ct | signal ${t.signalTime} fill ${t.entryTime} @ ${t.entryPrice} | exit ${t.exitTime} @ ${t.exitPrice} (${t.exitReason}) | net ${money(t.netPnl)} | ${t.rMultiple.toFixed(2)} R`,
    );
  }
  lines.push(``, `## Skipped signals`, ``);
  if (input.result.skipped.length === 0) lines.push(`None.`);
  for (const s of input.result.skipped) {
    lines.push(`- ${s.signalTime} ${s.side}: ${s.reason}`);
  }
  lines.push(``, `No broker orders were submitted. This report is a simulation record.`);
  return lines.join("\n");
}

export function buildHtmlReport(input: ReportInput): string {
  const md = buildMarkdownReport(input);
  const escaped = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>ARAGON Breakout Lab Report</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #0b1016; color: #e8eef5; padding: 24px; }
    pre { white-space: pre-wrap; }
    .badge { color: #f5c16c; font-weight: 700; }
  </style>
</head>
<body>
  <p class="badge">SIMULATION ONLY — NO BROKER CONNECTION</p>
  <pre>${escaped}</pre>
</body>
</html>`;
}

export function tradesToCsv(result: EngineResult): string {
  const header = [
    "id",
    "side",
    "signalTime",
    "entryTime",
    "exitTime",
    "contracts",
    "entryPrice",
    "exitPrice",
    "initialStop",
    "plannedRisk",
    "fees",
    "slippageCost",
    "netPnl",
    "rMultiple",
    "exitReason",
    "stopGap",
  ];
  const rows = result.trades.map((t) =>
    [
      t.id,
      t.side,
      t.signalTime,
      t.entryTime,
      t.exitTime,
      t.contracts,
      t.entryPrice,
      t.exitPrice,
      t.initialStop,
      t.plannedRisk,
      t.fees,
      t.slippageCost,
      t.netPnl,
      t.rMultiple,
      t.exitReason,
      t.stopGap,
    ].join(","),
  );
  return [header.join(","), ...rows].join("\n");
}
