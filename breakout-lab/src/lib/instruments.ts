export const INSTRUMENT_ORDER = [
  "MES",
  "MCL",
  "MGC",
  "6E",
  "6B",
  "6J",
  "ZC",
  "ZW",
  "ZS",
  "MBT",
] as const;

export type InstrumentSymbol = (typeof INSTRUMENT_ORDER)[number];

export type InstrumentSpec = {
  symbol: InstrumentSymbol;
  name: string;
  exchange: string;
  contractSize: string;
  quoteUnits: string;
  tickSize: number;
  tickValue: number;
  pointValue: number;
  commissionPerSide: number;
  defaultSlippageTicks: number;
  priceDecimals: number;
  sessionTimeZone: string;
  rollover: string;
  quoteNote: string;
};

/**
 * Modeled commission/fee defaults are experiment inputs, not broker quotes.
 * Confirm live fees with the executing broker before any real-money use.
 * Specs follow CME Group / CBOT / NYMEX / COMEX published contract terms
 * as commonly cited for outright Globex ticks. Exchanges can change specs.
 */
export const INSTRUMENTS: Record<InstrumentSymbol, InstrumentSpec> = {
  MES: {
    symbol: "MES",
    name: "Micro E-mini S&P 500",
    exchange: "CME",
    contractSize: "$5 × S&P 500 Index",
    quoteUnits: "index points",
    tickSize: 0.25,
    tickValue: 1.25,
    pointValue: 5,
    commissionPerSide: 0.85,
    defaultSlippageTicks: 1,
    priceDecimals: 2,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Quarterly cycle (Mar/Jun/Sep/Dec). Modeled assumption: roll the continuous series 8 calendar days before the third Friday of the expiry month. This lab does not auto-roll imported CSVs; stitch or export a single contract month yourself.",
    quoteNote: "Quoted in S&P 500 index points. One point = $5.00 per contract.",
  },
  MCL: {
    symbol: "MCL",
    name: "Micro WTI Crude Oil",
    exchange: "NYMEX",
    contractSize: "100 barrels",
    quoteUnits: "USD per barrel",
    tickSize: 0.01,
    tickValue: 1.0,
    pointValue: 100,
    commissionPerSide: 0.85,
    defaultSlippageTicks: 1,
    priceDecimals: 2,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Monthly cycle. Modeled assumption: roll 3 business days before last trade of the nearby contract. Imported CSVs are treated as a single continuous series with no automatic roll adjustment.",
    quoteNote: "Quoted in USD per barrel. A $1.00 move = $100 per contract.",
  },
  MGC: {
    symbol: "MGC",
    name: "Micro Gold",
    exchange: "COMEX",
    contractSize: "10 troy ounces",
    quoteUnits: "USD per troy ounce",
    tickSize: 0.1,
    tickValue: 1.0,
    pointValue: 10,
    commissionPerSide: 0.85,
    defaultSlippageTicks: 1,
    priceDecimals: 1,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Active months commonly Feb/Apr/Jun/Aug/Oct/Dec. Modeled assumption: roll before first notice day of the nearby contract. No automatic roll adjustment is applied to imported CSVs.",
    quoteNote: "Quoted in USD per troy ounce. A $1.00 move = $10 per contract.",
  },
  "6E": {
    symbol: "6E",
    name: "Euro FX",
    exchange: "CME",
    contractSize: "125,000 EUR",
    quoteUnits: "USD per EUR",
    tickSize: 0.00005,
    tickValue: 6.25,
    pointValue: 125000,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 5,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Quarterly cycle (Mar/Jun/Sep/Dec). Modeled assumption: roll two business days before the last trade date (typically the Monday before the third Wednesday). No automatic roll adjustment.",
    quoteNote: "Quoted in USD per euro. One full 1.00000 move = $125,000 per contract.",
  },
  "6B": {
    symbol: "6B",
    name: "British Pound",
    exchange: "CME",
    contractSize: "62,500 GBP",
    quoteUnits: "USD per GBP",
    tickSize: 0.0001,
    tickValue: 6.25,
    pointValue: 62500,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 4,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Quarterly cycle (Mar/Jun/Sep/Dec). Modeled assumption: roll two business days before last trade. No automatic roll adjustment.",
    quoteNote: "Quoted in USD per pound. One full 1.0000 move = $62,500 per contract.",
  },
  "6J": {
    symbol: "6J",
    name: "Japanese Yen",
    exchange: "CME",
    contractSize: "12,500,000 JPY",
    quoteUnits: "USD per JPY",
    tickSize: 0.0000005,
    tickValue: 6.25,
    pointValue: 12500000,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 7,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Quarterly cycle (Mar/Jun/Sep/Dec). Modeled assumption: roll two business days before last trade. No automatic roll adjustment.",
    quoteNote:
      "Quoted in USD per yen (for example 0.0065000). One full 1.0 move = $12,500,000 per contract.",
  },
  ZC: {
    symbol: "ZC",
    name: "Corn",
    exchange: "CBOT",
    contractSize: "5,000 bushels",
    quoteUnits: "cents per bushel",
    tickSize: 0.25,
    tickValue: 12.5,
    pointValue: 50,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 2,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Cycle Mar/May/Jul/Sep/Dec. Modeled assumption: roll before first notice day. Import prices in cents per bushel (for example 452.25), not dollars. No automatic roll adjustment.",
    quoteNote:
      "Quoted in cents per bushel. Tick = 1/4 cent = $12.50. A 1.00 quote-unit (1 cent) move = $50 per contract.",
  },
  ZW: {
    symbol: "ZW",
    name: "Chicago SRW Wheat",
    exchange: "CBOT",
    contractSize: "5,000 bushels",
    quoteUnits: "cents per bushel",
    tickSize: 0.25,
    tickValue: 12.5,
    pointValue: 50,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 2,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Cycle Mar/May/Jul/Sep/Dec. Modeled assumption: roll before first notice day. Import prices in cents per bushel. No automatic roll adjustment.",
    quoteNote:
      "Quoted in cents per bushel. Tick = 1/4 cent = $12.50. A 1.00 quote-unit (1 cent) move = $50 per contract.",
  },
  ZS: {
    symbol: "ZS",
    name: "Soybeans",
    exchange: "CBOT",
    contractSize: "5,000 bushels",
    quoteUnits: "cents per bushel",
    tickSize: 0.25,
    tickValue: 12.5,
    pointValue: 50,
    commissionPerSide: 2.1,
    defaultSlippageTicks: 1,
    priceDecimals: 2,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Cycle Jan/Mar/May/Jul/Aug/Sep/Nov. Modeled assumption: roll before first notice day. Import prices in cents per bushel. No automatic roll adjustment.",
    quoteNote:
      "Quoted in cents per bushel. Tick = 1/4 cent = $12.50. A 1.00 quote-unit (1 cent) move = $50 per contract.",
  },
  MBT: {
    symbol: "MBT",
    name: "Micro Bitcoin",
    exchange: "CME",
    contractSize: "0.10 bitcoin",
    quoteUnits: "USD per bitcoin",
    tickSize: 5,
    tickValue: 0.5,
    pointValue: 0.1,
    commissionPerSide: 1.25,
    defaultSlippageTicks: 1,
    priceDecimals: 0,
    sessionTimeZone: "America/Chicago",
    rollover:
      "Monthly cash-settled cycle. Modeled assumption: roll before the last Friday of the contract month. No automatic roll adjustment.",
    quoteNote: "Quoted in USD per bitcoin. A $1.00 move = $0.10 per contract. Tick = $5.00 = $0.50.",
  },
};

export function isInstrumentSymbol(value: string): value is InstrumentSymbol {
  return (INSTRUMENT_ORDER as readonly string[]).includes(value);
}

export function getInstrument(symbol: string): InstrumentSpec {
  if (!isInstrumentSymbol(symbol)) {
    throw new Error(`Unknown instrument: ${symbol}`);
  }
  return INSTRUMENTS[symbol];
}

export function roundToTick(price: number, tickSize: number): number {
  const ticks = Math.round(price / tickSize);
  return Number((ticks * tickSize).toFixed(10));
}
