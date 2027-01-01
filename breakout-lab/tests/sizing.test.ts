import { describe, expect, it } from "vitest";
import { INSTRUMENT_ORDER, getInstrument } from "../src/lib/instruments";
import { sizeContracts } from "../src/lib/strategy/sizing";

describe("whole-contract sizing for every instrument", () => {
  for (const symbol of INSTRUMENT_ORDER) {
    it(`${symbol}: sizes whole contracts within $200 and skips when 1 contract exceeds the budget`, () => {
      const spec = getInstrument(symbol);
      const entry = 100;
      const tightStop = entry - spec.tickSize * 2;
      const sized = sizeContracts({
        spec,
        entryPrice: entry,
        stopPrice: tightStop,
        riskCeiling: 200,
        commissionPerSide: spec.commissionPerSide,
        slippageTicks: spec.defaultSlippageTicks,
      });

      if (sized.riskPerContract <= 200) {
        expect(sized.skip).toBe(false);
        expect(sized.contracts).toBeGreaterThanOrEqual(1);
        expect(Number.isInteger(sized.contracts)).toBe(true);
        expect(sized.plannedRisk).toBeLessThanOrEqual(200);
      }

      const wideStop = entry - (400 / spec.pointValue);
      const skipped = sizeContracts({
        spec,
        entryPrice: entry,
        stopPrice: wideStop,
        riskCeiling: 200,
        commissionPerSide: spec.commissionPerSide,
        slippageTicks: spec.defaultSlippageTicks,
      });
      expect(skipped.skip).toBe(true);
      expect(skipped.contracts).toBe(0);
      expect(skipped.reason).toMatch(/exceeds the \$200/);
    });
  }
});
