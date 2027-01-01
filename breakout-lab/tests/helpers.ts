import type { Bar } from "../src/lib/strategy/types";
import { defaultParams, type StrategyParams } from "../src/lib/defaults";
import { getInstrument, type InstrumentSymbol } from "../src/lib/instruments";

export function bar(time: string, open: number, high: number, low: number, close: number): Bar {
  return { time, open, high, low, close, volume: 1000 };
}

export function isoMinutes(startIso: string, index: number, step = 5): string {
  return new Date(new Date(startIso).getTime() + index * step * 60_000).toISOString();
}

export function paramsFor(symbol: InstrumentSymbol, extra: Partial<StrategyParams> = {}): StrategyParams {
  const spec = getInstrument(symbol);
  return {
    ...defaultParams(symbol, "5m"),
    commissionPerSide: spec.commissionPerSide,
    slippageTicks: spec.defaultSlippageTicks,
    ...extra,
  };
}

export function flatBars(count: number, price: number, start = "2024-01-08T15:00:00.000Z"): Bar[] {
  return Array.from({ length: count }, (_, i) =>
    bar(isoMinutes(start, i), price, price + 0.25, price - 0.25, price),
  );
}
