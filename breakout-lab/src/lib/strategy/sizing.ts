import type { InstrumentSpec } from "../instruments";
import { feeDollars, slippageDollars } from "./costs";

export type SizeInput = {
  spec: InstrumentSpec;
  entryPrice: number;
  stopPrice: number;
  riskCeiling: number;
  commissionPerSide: number;
  slippageTicks: number;
};

export type SizeResult = {
  contracts: number;
  stopDistance: number;
  riskPerContract: number;
  plannedRisk: number;
  skip: boolean;
  reason: string | null;
};

/**
 * Whole-contract sizing. Planned risk includes modeled round-trip fees and
 * round-trip slippage. If one contract already exceeds the ceiling, skip.
 */
export function sizeContracts(input: SizeInput): SizeResult {
  const stopDistance = Math.abs(input.entryPrice - input.stopPrice);
  const priceRisk = stopDistance * input.spec.pointValue;
  const fees = feeDollars(input.commissionPerSide, 1, 2);
  const slip = slippageDollars(input.spec, input.slippageTicks, 1, 2);
  const riskPerContract = priceRisk + fees + slip;

  if (!(riskPerContract > 0) || !Number.isFinite(riskPerContract)) {
    return {
      contracts: 0,
      stopDistance,
      riskPerContract,
      plannedRisk: 0,
      skip: true,
      reason: "Invalid stop distance or contract risk; entry skipped.",
    };
  }

  if (riskPerContract > input.riskCeiling) {
    return {
      contracts: 0,
      stopDistance,
      riskPerContract,
      plannedRisk: riskPerContract,
      skip: true,
      reason: `1 contract planned risk $${riskPerContract.toFixed(2)} exceeds the $${input.riskCeiling.toFixed(2)} risk ceiling (includes modeled fees and slippage).`,
    };
  }

  const contracts = Math.floor(input.riskCeiling / riskPerContract);
  if (contracts < 1) {
    return {
      contracts: 0,
      stopDistance,
      riskPerContract,
      plannedRisk: riskPerContract,
      skip: true,
      reason: `1 contract planned risk $${riskPerContract.toFixed(2)} exceeds the $${input.riskCeiling.toFixed(2)} risk ceiling (includes modeled fees and slippage).`,
    };
  }

  return {
    contracts,
    stopDistance,
    riskPerContract,
    plannedRisk: riskPerContract * contracts,
    skip: false,
    reason: null,
  };
}
