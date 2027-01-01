import { getInstrument } from "../instruments";
import type { StrategyParams } from "../defaults";
import { applyEntrySlippage, applyExitSlippage, feeDollars, pricePnl } from "./costs";
import { priorDonchian, wilderAtr } from "./indicators";
import { computeMetrics } from "./metrics";
import { sessionDateChicago } from "./session";
import { sizeContracts } from "./sizing";
import type { Bar, EngineResult, EquityPoint, Side, SkippedSignal, Trade } from "./types";

type OpenPosition = {
  side: Side;
  signalIndex: number;
  entryIndex: number;
  signalClose: number;
  channelHigh: number;
  channelLow: number;
  rawEntryOpen: number;
  entryPrice: number;
  contracts: number;
  atr: number;
  initialStop: number;
  stop: number;
  plannedRisk: number;
  plannedRiskPerContract: number;
  sessionDate: string;
};

function splitBounds(barCount: number, params: StrategyParams): { start: number; end: number; splitIndex: number } {
  const splitIndex = Math.min(
    barCount - 1,
    Math.max(1, Math.floor(barCount * params.inSampleFraction)),
  );
  if (params.splitMode === "in_sample") return { start: 0, end: splitIndex, splitIndex };
  if (params.splitMode === "out_of_sample") return { start: splitIndex, end: barCount, splitIndex };
  return { start: 0, end: barCount, splitIndex };
}

function tightenStop(side: Side, current: number, candidate: number): number {
  return side === "long" ? Math.max(current, candidate) : Math.min(current, candidate);
}

export function runBreakoutEngine(bars: Bar[], params: StrategyParams): EngineResult {
  const spec = getInstrument(params.instrument);
  const commission = params.commissionPerSide > 0 ? params.commissionPerSide : spec.commissionPerSide;
  const atrs = wilderAtr(bars, params.atrPeriod);
  const { start, end, splitIndex } = splitBounds(bars.length, params);

  const trades: Trade[] = [];
  const skipped: SkippedSignal[] = [];
  const equityCurve: EquityPoint[] = [];

  let cash = params.startingEquity;
  let position: OpenPosition | null = null;
  let session = "";
  let sessionRealized = 0;
  let lockedOut = false;
  let tradeSeq = 0;

  const mark = (bar: Bar) => {
    let unrealized = 0;
    if (position) {
      unrealized = pricePnl(
        position.side,
        position.entryPrice,
        bar.close,
        spec.pointValue,
        position.contracts,
      );
    }
    equityCurve.push({
      time: bar.time,
      equity: cash + unrealized,
      cash,
      unrealized,
    });
  };

  const closePosition = (
    bar: Bar,
    rawExit: number,
    reason: Trade["exitReason"],
    stopGap: boolean,
  ) => {
    if (!position) return;
    const exitPrice = applyExitSlippage(position.side, rawExit, spec.tickSize, params.slippageTicks);
    const fees = feeDollars(commission, position.contracts, 2);
    const entrySlip =
      Math.abs(position.entryPrice - position.rawEntryOpen) * spec.pointValue * position.contracts;
    const exitSlip = Math.abs(exitPrice - rawExit) * spec.pointValue * position.contracts;
    const slippageCost = entrySlip + exitSlip;
    const grossPnl = pricePnl(
      position.side,
      position.rawEntryOpen,
      rawExit,
      spec.pointValue,
      position.contracts,
    );
    const netPnl =
      pricePnl(position.side, position.entryPrice, exitPrice, spec.pointValue, position.contracts) -
      fees;
    cash += netPnl;
    sessionRealized += netPnl;
    if (sessionRealized <= -params.dailyStop) lockedOut = true;
    tradeSeq += 1;
    trades.push({
      id: `T${tradeSeq}`,
      side: position.side,
      signalTime: bars[position.signalIndex].time,
      entryTime: bars[position.entryIndex].time,
      exitTime: bar.time,
      signalClose: position.signalClose,
      channelHigh: position.channelHigh,
      channelLow: position.channelLow,
      rawEntryOpen: position.rawEntryOpen,
      entryPrice: position.entryPrice,
      exitPrice,
      rawExit,
      contracts: position.contracts,
      atr: position.atr,
      initialStop: position.initialStop,
      plannedRisk: position.plannedRisk,
      plannedRiskPerContract: position.plannedRiskPerContract,
      fees,
      slippageCost,
      grossPnl,
      netPnl,
      rMultiple: position.plannedRisk === 0 ? 0 : netPnl / position.plannedRisk,
      exitReason: reason,
      stopGap,
      sessionDate: position.sessionDate,
    });
    position = null;
  };

  for (let i = 0; i < bars.length; i += 1) {
    const bar = bars[i];
    const day = sessionDateChicago(bar.time);
    if (day !== session) {
      session = day;
      sessionRealized = 0;
      lockedOut = false;
    }

    if (position && i >= position.entryIndex) {
      const stop = position.stop;
      if (position.side === "long") {
        if (bar.open <= stop) {
          closePosition(bar, bar.open, "gap_stop", true);
        } else if (bar.low <= stop) {
          closePosition(bar, stop, "stop", false);
        }
      } else if (bar.open >= stop) {
        closePosition(bar, bar.open, "gap_stop", true);
      } else if (bar.high >= stop) {
        closePosition(bar, stop, "stop", false);
      }

      if (position) {
        const trail = priorDonchian(bars, i + 1, params.exitLookback);
        if (trail) {
          const candidate = position.side === "long" ? trail.low : trail.high;
          position.stop = tightenStop(position.side, position.stop, candidate);
        }
      }
    }

    const canSignal = i >= Math.max(params.entryLookback, params.atrPeriod) && i + 1 < bars.length;
    const signalInWindow = i >= start && i < end - 1;
    if (!position && canSignal && signalInWindow) {
      const channel = priorDonchian(bars, i, params.entryLookback);
      const atr = atrs[i];
      if (channel && atr !== null) {
        let side: Side | null = null;
        if (bar.close > channel.high) side = "long";
        else if (bar.close < channel.low) side = "short";
        if (side) {
          if (lockedOut) {
            skipped.push({
              signalTime: bar.time,
              side,
              reason: `Daily stop of $${params.dailyStop.toFixed(2)} reached for session ${day}. New entries locked until the next session.`,
              plannedRiskOneContract: null,
              channelHigh: channel.high,
              channelLow: channel.low,
              close: bar.close,
            });
          } else {
            const next = bars[i + 1];
            const rawOpen = next.open;
            const entryPrice = applyEntrySlippage(side, rawOpen, spec.tickSize, params.slippageTicks);
            const stopDist = params.atrMultiplier * atr;
            const initialStop =
              side === "long" ? entryPrice - stopDist : entryPrice + stopDist;
            const sized = sizeContracts({
              spec,
              entryPrice,
              stopPrice: initialStop,
              riskCeiling: params.riskCeiling,
              commissionPerSide: commission,
              slippageTicks: params.slippageTicks,
            });
            if (sized.skip) {
              skipped.push({
                signalTime: bar.time,
                side,
                reason: sized.reason ?? "Skipped",
                plannedRiskOneContract: sized.riskPerContract,
                channelHigh: channel.high,
                channelLow: channel.low,
                close: bar.close,
              });
            } else {
              position = {
                side,
                signalIndex: i,
                entryIndex: i + 1,
                signalClose: bar.close,
                channelHigh: channel.high,
                channelLow: channel.low,
                rawEntryOpen: rawOpen,
                entryPrice,
                contracts: sized.contracts,
                atr,
                initialStop,
                stop: initialStop,
                plannedRisk: sized.plannedRisk,
                plannedRiskPerContract: sized.riskPerContract,
                sessionDate: sessionDateChicago(next.time),
              };
            }
          }
        }
      }
    }

    mark(bar);
  }

  if (position) {
    const last = bars[bars.length - 1];
    closePosition(last, last.close, "end_of_data", false);
    if (equityCurve.length > 0) {
      equityCurve[equityCurve.length - 1] = {
        time: last.time,
        equity: cash,
        cash,
        unrealized: 0,
      };
    }
  }

  return {
    trades,
    skipped,
    equityCurve,
    metrics: computeMetrics(params.startingEquity, trades, equityCurve, skipped.length),
    barsUsed: bars.length,
    splitIndex,
  };
}

export function alertFingerprint(input: {
  instrument: string;
  timeframe: string;
  side: string;
  signalTime: string;
  presetKey: string;
}): string {
  return [
    input.instrument,
    input.timeframe,
    input.side,
    input.signalTime,
    input.presetKey,
  ].join("|");
}
