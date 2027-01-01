import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const dataset = ownedOrNotFound(await prisma.dataset.findUnique({ where: { id } }), auth.user!.id);
  if (!dataset) return error("Dataset not found.", 404);
  return json({
    dataset: {
      ...dataset,
      bars: JSON.parse(dataset.barsJson),
      warnings: JSON.parse(dataset.warningsJson),
      barsJson: undefined,
      warningsJson: undefined,
    },
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const dataset = ownedOrNotFound(await prisma.dataset.findUnique({ where: { id } }), auth.user!.id);
  if (!dataset) return error("Dataset not found.", 404);
  await prisma.dataset.delete({ where: { id } });
  return json({ ok: true });
}
