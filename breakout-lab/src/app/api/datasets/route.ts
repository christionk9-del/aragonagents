import { TIMEFRAMES, type Timeframe } from "@/lib/defaults";
import { isInstrumentSymbol } from "@/lib/instruments";
import { canonicalBarsPayload, parseOhlcCsv } from "@/lib/strategy/csv";
import { sha256Hex } from "@/lib/strategy/fingerprint";
import { prisma } from "@/lib/server/db";
import { error, json, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const datasets = await prisma.dataset.findMany({
    where: { userId: auth.user!.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      instrument: true,
      timeframe: true,
      timezone: true,
      fingerprint: true,
      barCount: true,
      missingBarCount: true,
      synthetic: true,
      warningsJson: true,
      createdAt: true,
    },
  });
  return json({ datasets });
}

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as
    | {
        name?: string;
        instrument?: string;
        timeframe?: string;
        timezone?: string;
        csv?: string;
        synthetic?: boolean;
      }
    | null;
  const instrument = body?.instrument ?? "";
  const timeframe = (body?.timeframe ?? "5m") as Timeframe;
  if (!isInstrumentSymbol(instrument)) return error("Select a supported contract identifier.", 400);
  if (!TIMEFRAMES.includes(timeframe)) return error("Timeframe must be 5m or 15m.", 400);
  if (!body?.csv) return error("CSV content is required.", 400);
  try {
    const parsed = parseOhlcCsv(body.csv, instrument, timeframe, body.timezone || "America/Chicago");
    const fingerprint = sha256Hex(canonicalBarsPayload(parsed.bars));
    const dataset = await prisma.dataset.create({
      data: {
        userId: auth.user!.id,
        name: body.name?.trim() || `${instrument} ${timeframe} import`,
        instrument,
        timeframe,
        timezone: body.timezone || "America/Chicago",
        fingerprint,
        barCount: parsed.bars.length,
        missingBarCount: parsed.missingBars.reduce((s, g) => s + g.missingCount, 0),
        synthetic: Boolean(body.synthetic) || parsed.syntheticLabeled,
        warningsJson: JSON.stringify(parsed.warnings),
        barsJson: JSON.stringify(parsed.bars),
      },
    });
    return json({
      dataset: {
        id: dataset.id,
        name: dataset.name,
        instrument: dataset.instrument,
        timeframe: dataset.timeframe,
        fingerprint: dataset.fingerprint,
        barCount: dataset.barCount,
        missingBarCount: dataset.missingBarCount,
        synthetic: dataset.synthetic,
        warnings: parsed.warnings,
        missingBars: parsed.missingBars,
      },
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : "CSV parse failed.", 400);
  }
}
