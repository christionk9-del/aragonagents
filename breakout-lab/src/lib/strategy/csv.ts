import { getInstrument, type InstrumentSymbol } from "../instruments";
import type { Timeframe } from "../defaults";
import type { Bar } from "./types";

export type CsvParseResult = {
  bars: Bar[];
  warnings: string[];
  missingBars: MissingGap[];
  timezoneAssumed: boolean;
  detectedTimezone: string | null;
  syntheticLabeled: boolean;
};

export type MissingGap = {
  after: string;
  before: string;
  missingCount: number;
  gapMinutes: number;
};

const TIME_KEYS = ["time", "datetime", "date", "timestamp", "time_utc"];
const OPEN_KEYS = ["open", "o"];
const HIGH_KEYS = ["high", "h"];
const LOW_KEYS = ["low", "l"];
const CLOSE_KEYS = ["close", "c"];
const VOLUME_KEYS = ["volume", "vol", "v"];

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (ch === "," && !quoted) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function findKey(headers: string[], keys: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().replace(/^\uFEFF/, "").trim());
  for (const key of keys) {
    const idx = lower.indexOf(key);
    if (idx >= 0) return idx;
  }
  return -1;
}

function hasOffset(raw: string): boolean {
  return /Z$/i.test(raw) || /[+-]\d{2}:?\d{2}$/.test(raw);
}

export function parseTimestamp(raw: string, assumedZone: string): { iso: string; assumed: boolean } {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    const ms = trimmed.length <= 10 ? n * 1000 : n;
    return { iso: new Date(ms).toISOString(), assumed: false };
  }
  if (hasOffset(trimmed)) {
    const d = new Date(trimmed);
    if (Number.isNaN(d.getTime())) throw new Error(`Unparseable timestamp: ${raw}`);
    return { iso: d.toISOString(), assumed: false };
  }
  const normalized = trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
  const guess = new Date(`${normalized}Z`);
  if (Number.isNaN(guess.getTime())) throw new Error(`Unparseable timestamp: ${raw}`);
  // Naive timestamps are stored as if they were UTC clock values, then the UI
  // warns that the user must verify the export timezone. Session dating later
  // interprets the stored instant in America/Chicago after the user confirms.
  void assumedZone;
  return { iso: guess.toISOString(), assumed: true };
}

export function timeframeMinutes(tf: Timeframe): number {
  return tf === "15m" ? 15 : 5;
}

export function detectMissingBars(bars: Bar[], timeframe: Timeframe): MissingGap[] {
  const step = timeframeMinutes(timeframe);
  const gaps: MissingGap[] = [];
  for (let i = 1; i < bars.length; i += 1) {
    const prev = new Date(bars[i - 1].time).getTime();
    const cur = new Date(bars[i].time).getTime();
    const gapMin = (cur - prev) / 60000;
    if (gapMin > step + 0.01 && gapMin < 6 * 60) {
      const missingCount = Math.round(gapMin / step) - 1;
      if (missingCount > 0) {
        gaps.push({
          after: bars[i - 1].time,
          before: bars[i].time,
          missingCount,
          gapMinutes: gapMin,
        });
      }
    }
  }
  return gaps;
}

export function parseOhlcCsv(
  text: string,
  instrument: InstrumentSymbol,
  timeframe: Timeframe,
  assumedZone = "America/Chicago",
): CsvParseResult {
  const warnings: string[] = [];
  const spec = getInstrument(instrument);
  const syntheticLabeled = /SYNTHETIC/i.test(text);
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one OHLC bar.");
  }

  const headers = splitCsvLine(lines[0]);
  const ti = findKey(headers, TIME_KEYS);
  const oi = findKey(headers, OPEN_KEYS);
  const hi = findKey(headers, HIGH_KEYS);
  const li = findKey(headers, LOW_KEYS);
  const ci = findKey(headers, CLOSE_KEYS);
  const vi = findKey(headers, VOLUME_KEYS);
  if (ti < 0 || oi < 0 || hi < 0 || li < 0 || ci < 0) {
    throw new Error(
      "CSV header must include time/datetime, open, high, low, and close columns (TradingView export compatible).",
    );
  }

  const bars: Bar[] = [];
  let assumedCount = 0;
  for (let r = 1; r < lines.length; r += 1) {
    const cols = splitCsvLine(lines[r]);
    const parsed = parseTimestamp(cols[ti] ?? "", assumedZone);
    if (parsed.assumed) assumedCount += 1;
    const open = Number(cols[oi]);
    const high = Number(cols[hi]);
    const low = Number(cols[li]);
    const close = Number(cols[ci]);
    if (![open, high, low, close].every((n) => Number.isFinite(n))) {
      throw new Error(`Non-numeric OHLC on row ${r + 1}.`);
    }
    if (high < Math.max(open, close) || low > Math.min(open, close) || high < low) {
      warnings.push(`Row ${r + 1}: OHLC values are inconsistent (high/low do not bound open/close).`);
    }
    bars.push({
      time: parsed.iso,
      open,
      high,
      low,
      close,
      volume: vi >= 0 && cols[vi] !== "" ? Number(cols[vi]) : undefined,
    });
  }

  bars.sort((a, b) => a.time.localeCompare(b.time));

  if (assumedCount > 0) {
    warnings.push(
      `Timezone warning: ${assumedCount} timestamp(s) have no UTC offset. Verify the TradingView export timezone before trusting session dates. Assumed zone for this import: ${assumedZone}.`,
    );
  }

  if (instrument === "ZC" || instrument === "ZW" || instrument === "ZS") {
    const median = bars[Math.floor(bars.length / 2)]?.close ?? 0;
    if (median > 0 && median < 50) {
      warnings.push(
        `${spec.symbol} is quoted in cents per bushel. Median close ${median} looks like a dollar quote. Confirm quote units before running.`,
      );
    }
  }

  if (instrument === "6J") {
    const median = bars[Math.floor(bars.length / 2)]?.close ?? 0;
    if (median > 1) {
      warnings.push(
        "6J is quoted in USD per JPY (for example 0.0065000). Median close looks inverted or scaled. Confirm quote units.",
      );
    }
  }

  const missingBars = detectMissingBars(bars, timeframe);
  if (missingBars.length > 0) {
    const total = missingBars.reduce((s, g) => s + g.missingCount, 0);
    warnings.push(
      `Missing-bar detection: ${missingBars.length} gap(s), about ${total} missing ${timeframe} bar(s). Gaps longer than 6 hours are treated as session breaks, not missing bars.`,
    );
  }

  if (!syntheticLabeled) {
    warnings.push(
      "This file is not labeled SYNTHETIC. Treat imported history as user-supplied data. The lab never invents historical performance.",
    );
  } else {
    warnings.push("SYNTHETIC — NOT HISTORICAL MARKET DATA. Results describe this sample file only.");
  }

  return {
    bars,
    warnings,
    missingBars,
    timezoneAssumed: assumedCount > 0,
    detectedTimezone: assumedCount > 0 ? null : "offset-present",
    syntheticLabeled,
  };
}

export function canonicalBarsPayload(bars: Bar[]): string {
  return bars
    .map((b) => `${b.time},${b.open},${b.high},${b.low},${b.close},${b.volume ?? ""}`)
    .join("\n");
}
