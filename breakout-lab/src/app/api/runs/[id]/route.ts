import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const run = ownedOrNotFound(await prisma.run.findUnique({ where: { id } }), auth.user!.id);
  if (!run) return error("Run not found.", 404);
  return json({
    run: {
      id: run.id,
      name: run.name,
      datasetId: run.datasetId,
      notes: run.notes,
      fingerprint: run.fingerprint,
      splitLabel: run.splitLabel,
      createdAt: run.createdAt,
      params: JSON.parse(run.paramsJson),
      metrics: JSON.parse(run.metricsJson),
      trades: JSON.parse(run.tradesJson),
      skipped: JSON.parse(run.skippedJson),
      equity: JSON.parse(run.equityJson),
    },
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const run = ownedOrNotFound(await prisma.run.findUnique({ where: { id } }), auth.user!.id);
  if (!run) return error("Run not found.", 404);
  const body = (await request.json().catch(() => null)) as { notes?: string; name?: string } | null;
  const updated = await prisma.run.update({
    where: { id },
    data: {
      notes: body?.notes ?? run.notes,
      name: body?.name?.trim() || run.name,
    },
  });
  return json({ run: { id: updated.id, notes: updated.notes, name: updated.name } });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const run = ownedOrNotFound(await prisma.run.findUnique({ where: { id } }), auth.user!.id);
  if (!run) return error("Run not found.", 404);
  await prisma.run.delete({ where: { id } });
  return json({ ok: true });
}
