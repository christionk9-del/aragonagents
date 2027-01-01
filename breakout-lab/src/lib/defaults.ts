import type { InstrumentSymbol } from "./instruments";

export const STARTING_EQUITY = 10_000;
export const RISK_CEILING = 200;
export const DEFAULT_DAILY_STOP = 600;
export const ENTRY_LOOKBACK = 20;
export const EXIT_LOOKBACK = 10;
export const ATR_PERIOD = 14;
export const ATR_MULTIPLIERS = [0.5, 0.75, 1.0, 1.5] as const;
export const TIMEFRAMES = ["5m", "15m"] as const;

export type Timeframe = (typeof TIMEFRAMES)[number];

export type StrategyParams = {
  instrument: InstrumentSymbol;
  timeframe: Timeframe;
  startingEquity: number;
  riskCeiling: number;
  dailyStop: number;
  entryLookback: number;
  exitLookback: number;
  atrPeriod: number;
  atrMultiplier: number;
  commissionPerSide: number;
  slippageTicks: number;
  inSampleFraction: number;
  splitMode: "full" | "in_sample" | "out_of_sample";
};

export const EXPERIMENT_DISCLAIMER =
  "These are experiment defaults, not validated recommendations. Market gaps can exceed planned risk. SIMULATION ONLY — NO BROKER CONNECTION.";

export function defaultParams(
  instrument: InstrumentSymbol,
  timeframe: Timeframe = "5m",
): StrategyParams {
  return {
    instrument,
    timeframe,
    startingEquity: STARTING_EQUITY,
    riskCeiling: RISK_CEILING,
    dailyStop: DEFAULT_DAILY_STOP,
    entryLookback: ENTRY_LOOKBACK,
    exitLookback: EXIT_LOOKBACK,
    atrPeriod: ATR_PERIOD,
    atrMultiplier: 1.0,
    commissionPerSide: 0,
    slippageTicks: 1,
    inSampleFraction: 0.7,
    splitMode: "full",
  };
}
