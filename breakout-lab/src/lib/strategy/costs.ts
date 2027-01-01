import type { InstrumentSpec } from "../instruments";

export function slippageDollars(
  spec: InstrumentSpec,
  slippageTicks: number,
  contracts: number,
  sides: number,
): number {
  return slippageTicks * spec.tickValue * contracts * sides;
}

export function feeDollars(
  commissionPerSide: number,
  contracts: number,
  sides: number,
): number {
  return commissionPerSide * contracts * sides;
}

export function applyEntrySlippage(
  side: "long" | "short",
  rawOpen: number,
  tickSize: number,
  slippageTicks: number,
): number {
  const slip = slippageTicks * tickSize;
  return side === "long" ? rawOpen + slip : rawOpen - slip;
}

export function applyExitSlippage(
  side: "long" | "short",
  rawExit: number,
  tickSize: number,
  slippageTicks: number,
): number {
  const slip = slippageTicks * tickSize;
  return side === "long" ? rawExit - slip : rawExit + slip;
}

export function pricePnl(
  side: "long" | "short",
  entry: number,
  exit: number,
  pointValue: number,
  contracts: number,
): number {
  const delta = side === "long" ? exit - entry : entry - exit;
  return delta * pointValue * contracts;
}
