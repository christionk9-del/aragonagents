import { describe, expect, it } from "vitest";
import { runBreakoutEngine } from "../src/lib/strategy/engine";
import { bar, isoMinutes, paramsFor } from "./helpers";

function losingDayBars() {
  const bars = [];
  const start = "2024-01-08T15:00:00.000Z";
  for (let i = 0; i < 80; i += 1) {
    bars.push(bar(isoMinutes(start, i), 5200, 5200.5, 5199.5, 5200));
  }
  // Repeated long breakouts that immediately gap down hard.
  for (const signal of [20, 28, 36, 44]) {
    bars[signal] = bar(bars[signal].time, 5200, 5202, 5199.5, 5201.25);
    bars[signal + 1] = bar(bars[signal + 1].time, 5201.5, 5201.75, 5201.25, 5201.5);
    bars[signal + 2] = bar(bars[signal + 2].time, 5000, 5001, 4999, 5000);
  }
  // Another signal later the same Chicago date.
  bars[52] = bar(bars[52].time, 5200, 5202, 5199.5, 5201.25);
  bars[53] = bar(bars[53].time, 5201.5, 5202, 5201, 5201.5);
  // Next Chicago session date.
  const nextDay = "2024-01-09T15:00:00.000Z";
  for (let i = 0; i < 30; i += 1) {
    bars.push(bar(isoMinutes(nextDay, i), 5200, 5200.5, 5199.5, 5200));
  }
  const offset = 80;
  bars[offset + 20] = bar(bars[offset + 20].time, 5200, 5202, 5199.5, 5201.25);
  bars[offset + 21] = bar(bars[offset + 21].time, 5201.5, 5202, 5201, 5201.5);
  return bars;
}

describe("daily stop lockout", () => {
  it("locks new entries after the editable daily stop and resets next session", () => {
    const result = runBreakoutEngine(
      losingDayBars(),
      paramsFor("MES", { dailyStop: 600, atrMultiplier: 0.5, slippageTicks: 0, commissionPerSide: 0 }),
    );
    const locked = result.skipped.filter((s) => s.reason.includes("Daily stop"));
    expect(locked.length).toBeGreaterThan(0);
    const nextDayTrade = result.trades.find((t) => t.entryTime.startsWith("2024-01-09"));
    expect(nextDayTrade).toBeTruthy();
  });
});
