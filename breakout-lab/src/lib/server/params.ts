import { defaultParams, TIMEFRAMES, type StrategyParams, type Timeframe } from "../defaults";
import { getInstrument, isInstrumentSymbol } from "../instruments";

export function parseStrategyParams(input: Partial<StrategyParams> & { instrument?: string }): StrategyParams {
  const instrument = input.instrument ?? "MES";
  if (!isInstrumentSymbol(instrument)) {
    throw new Error("Instrument must be one of MES, MCL, MGC, 6E, 6B, 6J, ZC, ZW, ZS, MBT.");
  }
  const timeframe = (input.timeframe ?? "5m") as Timeframe;
  if (!TIMEFRAMES.includes(timeframe)) {
    throw new Error("Timeframe must be 5m or 15m.");
  }
  const spec = getInstrument(instrument);
  const base = defaultParams(instrument, timeframe);
  const atrMultiplier = Number(input.atrMultiplier ?? base.atrMultiplier);
  if (![0.5, 0.75, 1, 1.5].includes(atrMultiplier) && !(atrMultiplier > 0)) {
    throw new Error("ATR multiplier must be a positive number.");
  }
  return {
    ...base,
    ...input,
    instrument,
    timeframe,
    startingEquity: Number(input.startingEquity ?? base.startingEquity),
    riskCeiling: Number(input.riskCeiling ?? base.riskCeiling),
    dailyStop: Number(input.dailyStop ?? base.dailyStop),
    entryLookback: Number(input.entryLookback ?? base.entryLookback),
    exitLookback: Number(input.exitLookback ?? base.exitLookback),
    atrPeriod: Number(input.atrPeriod ?? base.atrPeriod),
    atrMultiplier,
    commissionPerSide: Number(input.commissionPerSide ?? spec.commissionPerSide),
    slippageTicks: Number(input.slippageTicks ?? spec.defaultSlippageTicks),
    inSampleFraction: Number(input.inSampleFraction ?? 0.7),
    splitMode: input.splitMode ?? "full",
  };
}
