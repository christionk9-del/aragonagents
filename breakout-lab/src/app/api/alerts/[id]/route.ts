import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const alert = ownedOrNotFound(await prisma.alert.findUnique({ where: { id } }), auth.user!.id);
  if (!alert) return error("Alert not found.", 404);
  await prisma.alert.delete({ where: { id } });
  return json({ ok: true });
}
