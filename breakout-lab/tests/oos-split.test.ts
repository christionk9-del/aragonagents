import { describe, expect, it } from "vitest";
import { runBreakoutEngine } from "../src/lib/strategy/engine";
import { generateSyntheticCsv } from "../src/lib/sample-data";
import { parseOhlcCsv } from "../src/lib/strategy/csv";
import { paramsFor } from "./helpers";

describe("unseen / out-of-sample split workflow", () => {
  it("keeps in-sample and out-of-sample trades on opposite sides of the split", () => {
    const parsed = parseOhlcCsv(generateSyntheticCsv("MES", "5m", 240), "MES", "5m");
    const full = paramsFor("MES", { splitMode: "full", inSampleFraction: 0.7 });
    const ins = runBreakoutEngine(parsed.bars, { ...full, splitMode: "in_sample" });
    const oos = runBreakoutEngine(parsed.bars, { ...full, splitMode: "out_of_sample" });
    const splitTime = parsed.bars[ins.splitIndex].time;
    for (const trade of ins.trades) {
      expect(trade.signalTime < splitTime).toBe(true);
    }
    for (const trade of oos.trades) {
      expect(trade.signalTime >= splitTime).toBe(true);
    }
    expect(ins.splitIndex).toBe(oos.splitIndex);
  });
});
