import { prisma } from "@/lib/server/db";
import { error, json, requireAccess } from "@/lib/server/http";

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as { runIds?: string[] } | null;
  const ids = body?.runIds ?? [];
  if (ids.length < 2) return error("Select at least two runs to compare.", 400);
  const runs = await prisma.run.findMany({
    where: { id: { in: ids }, userId: auth.user!.id },
  });
  if (runs.length !== ids.length) return error("One or more runs were not found.", 404);
  return json({
    comparison: runs.map((r) => ({
      id: r.id,
      name: r.name,
      fingerprint: r.fingerprint,
      splitLabel: r.splitLabel,
      params: JSON.parse(r.paramsJson),
      metrics: JSON.parse(r.metricsJson),
    })),
    notes: {
      closedTradeMaxDrawdown:
        "Peak-to-trough decline of equity measured only after trades close.",
      mtmMaxDrawdown:
        "Peak-to-trough decline of mark-to-market equity, including open-trade marks at each bar close.",
    },
  });
}
