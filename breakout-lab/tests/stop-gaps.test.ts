import { describe, expect, it } from "vitest";
import { runBreakoutEngine } from "../src/lib/strategy/engine";
import { bar, isoMinutes, paramsFor } from "./helpers";

describe("stop gaps", () => {
  it("records a realized loss larger than the $200 planned risk when the open gaps through the stop", () => {
    const bars = Array.from({ length: 36 }, (_, i) =>
      bar(isoMinutes("2024-01-08T15:00:00.000Z", i), 5200, 5201, 5199, 5200),
    );
    bars[20] = bar(bars[20].time, 5200, 5202, 5199.5, 5201.5);
    bars[21] = bar(bars[21].time, 5201.75, 5202, 5201.5, 5201.75);
    bars[22] = bar(bars[22].time, 5100, 5101, 5099, 5100);

    const result = runBreakoutEngine(
      bars,
      paramsFor("MES", { atrMultiplier: 0.5, slippageTicks: 0, commissionPerSide: 0 }),
    );
    const gapTrade = result.trades.find((t) => t.stopGap);
    expect(gapTrade).toBeTruthy();
    expect(gapTrade?.exitReason).toBe("gap_stop");
    expect(gapTrade!.plannedRisk).toBeLessThanOrEqual(200);
    expect(gapTrade!.netPnl).toBeLessThan(-200);
  });
});
