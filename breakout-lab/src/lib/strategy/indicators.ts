import type { Bar } from "./types";

export type Channel = { high: number; low: number };

/**
 * Donchian channel of `length` bars ending immediately BEFORE `endExclusive`.
 * The bar at `endExclusive` is never included. This is the look-ahead guard.
 */
export function priorDonchian(
  bars: Bar[],
  endExclusive: number,
  length: number,
): Channel | null {
  const start = endExclusive - length;
  if (start < 0 || endExclusive > bars.length || length <= 0) return null;
  let high = -Infinity;
  let low = Infinity;
  for (let i = start; i < endExclusive; i += 1) {
    high = Math.max(high, bars[i].high);
    low = Math.min(low, bars[i].low);
  }
  return { high, low };
}

export function trueRange(bar: Bar, prevClose: number | null): number {
  if (prevClose === null) return bar.high - bar.low;
  return Math.max(
    bar.high - bar.low,
    Math.abs(bar.high - prevClose),
    Math.abs(bar.low - prevClose),
  );
}

/** Wilder ATR. Index i uses bars 0..i inclusive (known at the close of bar i). */
export function wilderAtr(bars: Bar[], period: number): Array<number | null> {
  const out: Array<number | null> = Array(bars.length).fill(null);
  if (bars.length === 0 || period <= 0) return out;
  const trs: number[] = [];
  for (let i = 0; i < bars.length; i += 1) {
    const prev = i === 0 ? null : bars[i - 1].close;
    trs.push(trueRange(bars[i], prev));
    if (i === period - 1) {
      const sum = trs.reduce((a, b) => a + b, 0);
      out[i] = sum / period;
    } else if (i >= period) {
      const prevAtr = out[i - 1];
      if (prevAtr !== null) {
        out[i] = (prevAtr * (period - 1) + trs[i]) / period;
      }
    }
  }
  return out;
}
