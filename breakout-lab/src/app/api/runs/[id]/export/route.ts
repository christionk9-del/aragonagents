import { prisma } from "@/lib/server/db";
import { error, ownedOrNotFound, requireAccess } from "@/lib/server/http";
import {
  buildHtmlReport,
  buildJsonReport,
  buildMarkdownReport,
  tradesToCsv,
} from "@/lib/strategy/reports";
import type { StrategyParams } from "@/lib/defaults";
import type { EngineResult } from "@/lib/strategy/types";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const run = ownedOrNotFound(
    await prisma.run.findUnique({ where: { id }, include: { dataset: true } }),
    auth.user!.id,
  );
  if (!run) return error("Run not found.", 404);
  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "markdown";
  const result: EngineResult = {
    trades: JSON.parse(run.tradesJson),
    skipped: JSON.parse(run.skippedJson),
    equityCurve: JSON.parse(run.equityJson),
    metrics: JSON.parse(run.metricsJson),
    barsUsed: run.dataset.barCount,
    splitIndex: 0,
  };
  const input = {
    runName: run.name,
    createdAt: run.createdAt.toISOString(),
    datasetName: run.dataset.name,
    datasetFingerprint: run.fingerprint,
    synthetic: run.dataset.synthetic,
    params: JSON.parse(run.paramsJson) as StrategyParams,
    result,
  };

  if (format === "json") {
    return new Response(JSON.stringify(buildJsonReport(input), null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${run.name.replace(/\s+/g, "_")}.json"`,
      },
    });
  }
  if (format === "html") {
    return new Response(buildHtmlReport(input), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${run.name.replace(/\s+/g, "_")}.html"`,
      },
    });
  }
  if (format === "csv") {
    return new Response(tradesToCsv(result), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${run.name.replace(/\s+/g, "_")}_ledger.csv"`,
      },
    });
  }
  return new Response(buildMarkdownReport(input), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${run.name.replace(/\s+/g, "_")}.md"`,
    },
  });
}
