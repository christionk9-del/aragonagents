import { describe, expect, it } from "vitest";
import { detectMissingBars, parseOhlcCsv } from "../src/lib/strategy/csv";
import { bar, isoMinutes } from "./helpers";

describe("missing bars handling and detection", () => {
  it("detects a missing 5m bar and ignores session-length gaps", () => {
    const bars = [
      bar(isoMinutes("2024-01-08T15:00:00.000Z", 0), 1, 1, 1, 1),
      bar(isoMinutes("2024-01-08T15:00:00.000Z", 1), 1, 1, 1, 1),
      bar(isoMinutes("2024-01-08T15:00:00.000Z", 3), 1, 1, 1, 1),
      bar("2024-01-08T22:00:00.000Z", 1, 1, 1, 1),
    ];
    const gaps = detectMissingBars(bars, "5m");
    expect(gaps).toHaveLength(1);
    expect(gaps[0].missingCount).toBe(1);
  });

  it("parser warns when bars are missing", () => {
    const csv = [
      "time,open,high,low,close",
      "2024-01-08T15:00:00.000Z,10,10,10,10",
      "2024-01-08T15:05:00.000Z,10,10,10,10",
      "2024-01-08T15:15:00.000Z,10,10,10,10",
    ].join("\n");
    const parsed = parseOhlcCsv(csv, "MES", "5m");
    expect(parsed.missingBars.length).toBe(1);
    expect(parsed.warnings.some((w) => w.includes("Missing-bar"))).toBe(true);
  });
});
