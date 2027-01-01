import { INSTRUMENT_ORDER, type InstrumentSymbol } from "./instruments";

type SynthSpec = {
  symbol: InstrumentSymbol;
  start: number;
  tick: number;
  drift: number;
  vol: number;
};

const SPECS: SynthSpec[] = [
  { symbol: "MES", start: 5200, tick: 0.25, drift: 0.04, vol: 1.6 },
  { symbol: "MCL", start: 72.4, tick: 0.01, drift: 0.002, vol: 0.08 },
  { symbol: "MGC", start: 2340.5, tick: 0.1, drift: 0.02, vol: 0.8 },
  { symbol: "6E", start: 1.085, tick: 0.00005, drift: 0.00001, vol: 0.00035 },
  { symbol: "6B", start: 1.272, tick: 0.0001, drift: 0.00001, vol: 0.0004 },
  { symbol: "6J", start: 0.00655, tick: 0.0000005, drift: 0.00000002, vol: 0.000002 },
  { symbol: "ZC", start: 452.25, tick: 0.25, drift: 0.01, vol: 0.6 },
  { symbol: "ZW", start: 568.5, tick: 0.25, drift: 0.01, vol: 0.7 },
  { symbol: "ZS", start: 1048.75, tick: 0.25, drift: 0.02, vol: 1.1 },
  { symbol: "MBT", start: 64500, tick: 5, drift: 2, vol: 80 },
];

function mulberry32(seed: number) {
  return function rand() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundTick(price: number, tick: number): number {
  return Math.round(price / tick) * tick;
}

export function generateSyntheticCsv(
  symbol: InstrumentSymbol,
  timeframe: "5m" | "15m",
  bars = 360,
): string {
  const spec = SPECS.find((s) => s.symbol === symbol);
  if (!spec) throw new Error(`No synthetic spec for ${symbol}`);
  const rand = mulberry32(symbol.split("").reduce((a, c) => a + c.charCodeAt(0), 17) + (timeframe === "15m" ? 99 : 1));
  const stepMin = timeframe === "15m" ? 15 : 5;
  const start = Date.UTC(2024, 0, 8, 14, 30, 0);
  let price = spec.start;
  const rows = [
    "# SYNTHETIC — NOT HISTORICAL MARKET DATA",
    "# ARAGON Breakout Lab sample file. Not a TradingView export. Not live market history.",
    "time,open,high,low,close,volume",
  ];
  for (let i = 0; i < bars; i += 1) {
    const t = new Date(start + i * stepMin * 60_000).toISOString();
    const shock = (rand() - 0.48) * spec.vol + spec.drift;
    const breakoutPulse = i > 40 && i % 47 === 0 ? spec.vol * 4 : 0;
    const open = price;
    const close = open + shock + breakoutPulse;
    const high = Math.max(open, close) + rand() * spec.vol;
    const low = Math.min(open, close) - rand() * spec.vol;
    const o = roundTick(open, spec.tick);
    const c = roundTick(close, spec.tick);
    const h = roundTick(Math.max(high, o, c), spec.tick);
    const l = roundTick(Math.min(low, o, c), spec.tick);
    const vol = Math.round(800 + rand() * 1200);
    const dec = spec.tick < 0.001 ? 7 : spec.tick < 0.01 ? 5 : spec.tick < 1 ? 2 : 0;
    rows.push(
      `${t},${o.toFixed(dec)},${h.toFixed(dec)},${l.toFixed(dec)},${c.toFixed(dec)},${vol}`,
    );
    price = c;
  }
  return rows.join("\n") + "\n";
}

export function allSyntheticFiles(): Array<{ filename: string; contents: string }> {
  const files: Array<{ filename: string; contents: string }> = [];
  for (const symbol of INSTRUMENT_ORDER) {
    for (const tf of ["5m", "15m"] as const) {
      files.push({
        filename: `SYNTHETIC_${symbol}_${tf}.csv`,
        contents: generateSyntheticCsv(symbol, tf),
      });
    }
  }
  return files;
}
