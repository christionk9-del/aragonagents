import { describe, expect, it } from "vitest";
import { getInstrument } from "../src/lib/instruments";
import { applyEntrySlippage, applyExitSlippage, feeDollars, slippageDollars } from "../src/lib/strategy/costs";

describe("modeled fees and slippage math", () => {
  it("MES one-tick round trip and fees match contract specs", () => {
    const mes = getInstrument("MES");
    expect(slippageDollars(mes, 1, 2, 2)).toBe(5);
    expect(feeDollars(mes.commissionPerSide, 2, 2)).toBeCloseTo(3.4);
    expect(applyEntrySlippage("long", 5200, mes.tickSize, 1)).toBe(5200.25);
    expect(applyExitSlippage("long", 5190, mes.tickSize, 1)).toBe(5189.75);
  });

  it("6E tick value and grain tick value are applied exactly", () => {
    expect(slippageDollars(getInstrument("6E"), 1, 1, 1)).toBe(6.25);
    expect(slippageDollars(getInstrument("ZC"), 1, 1, 2)).toBe(25);
    expect(slippageDollars(getInstrument("MBT"), 1, 1, 1)).toBe(0.5);
  });
});
