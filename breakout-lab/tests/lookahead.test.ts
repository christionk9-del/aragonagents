import { describe, expect, it } from "vitest";
import { priorDonchian } from "../src/lib/strategy/indicators";
import { runBreakoutEngine } from "../src/lib/strategy/engine";
import { bar, isoMinutes, paramsFor } from "./helpers";

describe("no look-ahead bias", () => {
  it("excludes the signal bar from the prior 20-bar channel", () => {
    const bars = Array.from({ length: 22 }, (_, i) =>
      bar(isoMinutes("2024-01-08T15:00:00.000Z", i), 100, 100.5, 99.5, 100),
    );
    bars[20] = bar(bars[20].time, 100, 120, 99.5, 101);
    const channel = priorDonchian(bars, 20, 20);
    expect(channel?.high).toBe(100.5);
    expect(channel?.high).not.toBe(120);
  });

  it("fills at the next bar open, not the signal close", () => {
    const bars = Array.from({ length: 40 }, (_, i) =>
      bar(isoMinutes("2024-01-08T15:00:00.000Z", i), 100, 100.5, 99.5, 100),
    );
    bars[20] = bar(bars[20].time, 100, 101.2, 99.8, 101.0);
    bars[21] = bar(bars[21].time, 101.5, 101.75, 101.25, 101.5);
    const result = runBreakoutEngine(bars, paramsFor("MES", { atrMultiplier: 1.5, commissionPerSide: 0, slippageTicks: 0 }));
    expect(result.trades.length).toBeGreaterThan(0);
    const trade = result.trades[0];
    expect(trade.signalTime).toBe(bars[20].time);
    expect(trade.entryTime).toBe(bars[21].time);
    expect(trade.rawEntryOpen).toBe(101.5);
    expect(trade.channelHigh).toBe(100.5);
    expect(trade.signalClose).toBe(101.0);
  });
});
