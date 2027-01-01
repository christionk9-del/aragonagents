import { describe, expect, it } from "vitest";
import { alertFingerprint } from "../src/lib/strategy/engine";

describe("duplicate alert detection", () => {
  it("builds a stable fingerprint so identical alerts collide", () => {
    const a = alertFingerprint({
      instrument: "MES",
      timeframe: "5m",
      side: "long",
      signalTime: "2024-01-08T15:00:00.000Z",
      presetKey: "manual",
    });
    const b = alertFingerprint({
      instrument: "MES",
      timeframe: "5m",
      side: "long",
      signalTime: "2024-01-08T15:00:00.000Z",
      presetKey: "manual",
    });
    const c = alertFingerprint({
      instrument: "MES",
      timeframe: "5m",
      side: "short",
      signalTime: "2024-01-08T15:00:00.000Z",
      presetKey: "manual",
    });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});
