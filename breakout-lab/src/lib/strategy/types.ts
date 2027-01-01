export type Bar = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

export type Side = "long" | "short";

export type Trade = {
  id: string;
  side: Side;
  signalTime: string;
  entryTime: string;
  exitTime: string;
  signalClose: number;
  channelHigh: number;
  channelLow: number;
  rawEntryOpen: number;
  entryPrice: number;
  exitPrice: number;
  rawExit: number;
  contracts: number;
  atr: number;
  initialStop: number;
  plannedRisk: number;
  plannedRiskPerContract: number;
  fees: number;
  slippageCost: number;
  grossPnl: number;
  netPnl: number;
  rMultiple: number;
  exitReason: "stop" | "gap_stop" | "end_of_data";
  stopGap: boolean;
  sessionDate: string;
};

export type SkippedSignal = {
  signalTime: string;
  side: Side;
  reason: string;
  plannedRiskOneContract: number | null;
  channelHigh: number;
  channelLow: number;
  close: number;
};

export type EquityPoint = {
  time: string;
  equity: number;
  cash: number;
  unrealized: number;
};

export type RunMetrics = {
  startingEquity: number;
  endingEquity: number;
  netReturnDollars: number;
  netReturnPct: number;
  closedTradeMaxDrawdown: number;
  closedTradeMaxDrawdownPct: number;
  mtmMaxDrawdown: number;
  mtmMaxDrawdownPct: number;
  winRate: number;
  expectancyR: number;
  profitFactor: number | null;
  totalFees: number;
  totalSlippage: number;
  totalModeledCosts: number;
  skippedSignals: number;
  tradeCount: number;
  wins: number;
  losses: number;
};

export type EngineResult = {
  trades: Trade[];
  skipped: SkippedSignal[];
  equityCurve: EquityPoint[];
  metrics: RunMetrics;
  barsUsed: number;
  splitIndex: number;
};
