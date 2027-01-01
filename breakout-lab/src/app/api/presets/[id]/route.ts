import { parseStrategyParams } from "@/lib/server/params";
import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const preset = ownedOrNotFound(await prisma.preset.findUnique({ where: { id } }), auth.user!.id);
  if (!preset) return error("Preset not found.", 404);
  const body = (await request.json().catch(() => null)) as
    | { name?: string; params?: Record<string, unknown> }
    | null;
  try {
    const params = body?.params ? parseStrategyParams(body.params as never) : JSON.parse(preset.paramsJson);
    const updated = await prisma.preset.update({
      where: { id },
      data: {
        name: body?.name?.trim() || preset.name,
        paramsJson: JSON.stringify(params),
      },
    });
    return json({ preset: { ...updated, params } });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Invalid preset.", 400);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const preset = ownedOrNotFound(await prisma.preset.findUnique({ where: { id } }), auth.user!.id);
  if (!preset) return error("Preset not found.", 404);
  await prisma.preset.delete({ where: { id } });
  return json({ ok: true });
}
