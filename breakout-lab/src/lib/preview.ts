import { defaultParams } from "./defaults";
import { generateSyntheticCsv } from "./sample-data";
import { parseOhlcCsv } from "./strategy/csv";
import { runBreakoutEngine } from "./strategy/engine";

export function buildLandingPreview() {
  const csv = generateSyntheticCsv("MES", "5m", 280);
  const parsed = parseOhlcCsv(csv, "MES", "5m");
  const params = defaultParams("MES", "5m");
  params.commissionPerSide = 0.85;
  const result = runBreakoutEngine(parsed.bars, params);
  return {
    label: "SYNTHETIC — NOT HISTORICAL MARKET DATA",
    instrument: "MES",
    timeframe: "5m",
    bars: parsed.bars.length,
    metrics: result.metrics,
    trades: result.trades.slice(0, 5),
    skipped: result.skipped.length,
  };
}
