import { parseStrategyParams } from "@/lib/server/params";
import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";
import { alertFingerprint, runBreakoutEngine } from "@/lib/strategy/engine";
import type { Bar } from "@/lib/strategy/types";
import type { StrategyParams } from "@/lib/defaults";

const DEFAULT_CHECKLIST = [
  { id: "fingerprint", label: "Dataset SHA-256 fingerprint recorded", done: true },
  { id: "timezone", label: "Timezone verified or warning acknowledged", done: false },
  { id: "costs", label: "Modeled fees and slippage reviewed", done: false },
  { id: "risk", label: "Risk ceiling and daily stop confirmed as experiment defaults", done: false },
  { id: "gaps", label: "Gap risk acknowledged: realized loss can exceed $200", done: false },
  { id: "oos", label: "Out-of-sample split held unseen until parameters were frozen", done: false },
  { id: "simulation", label: "Confirmed SIMULATION ONLY — no broker orders", done: true },
];

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const runs = await prisma.run.findMany({
    where: { userId: auth.user!.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      datasetId: true,
      paramsJson: true,
      metricsJson: true,
      fingerprint: true,
      splitLabel: true,
      notes: true,
      createdAt: true,
    },
  });
  return json({
    runs: runs.map((r) => ({
      ...r,
      params: JSON.parse(r.paramsJson),
      metrics: JSON.parse(r.metricsJson),
      paramsJson: undefined,
      metricsJson: undefined,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as
    | {
        datasetId?: string;
        presetId?: string;
        name?: string;
        params?: Partial<StrategyParams>;
        compareAtr?: boolean;
      }
    | null;
  if (!body?.datasetId) return error("datasetId is required.", 400);
  const dataset = ownedOrNotFound(
    await prisma.dataset.findUnique({ where: { id: body.datasetId } }),
    auth.user!.id,
  );
  if (!dataset) return error("Dataset not found.", 404);

  let params: StrategyParams;
  try {
    params = parseStrategyParams({
      instrument: dataset.instrument,
      timeframe: dataset.timeframe as StrategyParams["timeframe"],
      ...(body.params ?? {}),
    } as Partial<StrategyParams> & { instrument?: string });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Invalid parameters.", 400);
  }

  const bars = JSON.parse(dataset.barsJson) as Bar[];
  const multipliers = body.compareAtr ? [0.5, 0.75, 1.0, 1.5] : [params.atrMultiplier];
  const created = [];

  for (const atrMultiplier of multipliers) {
    const runParams = { ...params, atrMultiplier };
    const result = runBreakoutEngine(bars, runParams);
    const run = await prisma.run.create({
      data: {
        userId: auth.user!.id,
        datasetId: dataset.id,
        presetId: body.presetId,
        name: body.name?.trim() || `${dataset.instrument} ${dataset.timeframe} ATR ${atrMultiplier}`,
        paramsJson: JSON.stringify(runParams),
        metricsJson: JSON.stringify(result.metrics),
        tradesJson: JSON.stringify(result.trades),
        skippedJson: JSON.stringify(result.skipped),
        equityJson: JSON.stringify(result.equityCurve),
        fingerprint: dataset.fingerprint,
        splitLabel: runParams.splitMode,
      },
    });
    await prisma.checklist.create({
      data: {
        userId: auth.user!.id,
        runId: run.id,
        title: `Validation checklist — ${run.name}`,
        itemsJson: JSON.stringify(DEFAULT_CHECKLIST),
      },
    });
    for (const trade of result.trades) {
      await prisma.approval.create({
        data: {
          userId: auth.user!.id,
          runId: run.id,
          signalJson: JSON.stringify({
            tradeId: trade.id,
            side: trade.side,
            signalTime: trade.signalTime,
            contracts: trade.contracts,
            plannedRisk: trade.plannedRisk,
          }),
          status: "pending",
        },
      });
    }
    for (const skip of result.skipped) {
      const fp = alertFingerprint({
        instrument: dataset.instrument,
        timeframe: dataset.timeframe,
        side: skip.side,
        signalTime: skip.signalTime,
        presetKey: `${runParams.atrMultiplier}|${runParams.splitMode}`,
      });
      try {
        await prisma.alert.create({
          data: {
            userId: auth.user!.id,
            fingerprint: fp,
            instrument: dataset.instrument,
            timeframe: dataset.timeframe,
            side: skip.side,
            signalTime: skip.signalTime,
            message: skip.reason,
          },
        });
      } catch {
        // unique fingerprint: duplicate alert ignored
      }
    }
    for (const trade of result.trades) {
      const fp = alertFingerprint({
        instrument: dataset.instrument,
        timeframe: dataset.timeframe,
        side: trade.side,
        signalTime: trade.signalTime,
        presetKey: `${runParams.atrMultiplier}|${runParams.splitMode}`,
      });
      try {
        await prisma.alert.create({
          data: {
            userId: auth.user!.id,
            fingerprint: fp,
            instrument: dataset.instrument,
            timeframe: dataset.timeframe,
            side: trade.side,
            signalTime: trade.signalTime,
            message: `Simulated ${trade.side} ${trade.contracts} contract(s). Planned risk $${trade.plannedRisk.toFixed(2)}.`,
          },
        });
      } catch {
        // duplicate
      }
    }
    created.push({
      id: run.id,
      name: run.name,
      metrics: result.metrics,
      params: runParams,
      fingerprint: run.fingerprint,
    });
  }

  return json({ runs: created });
}
