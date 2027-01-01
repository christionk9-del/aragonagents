import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const checklist = ownedOrNotFound(
    await prisma.checklist.findUnique({ where: { id } }),
    auth.user!.id,
  );
  if (!checklist) return error("Checklist not found.", 404);
  const body = (await request.json().catch(() => null)) as
    | { items?: Array<{ id: string; label: string; done: boolean }> }
    | null;
  const updated = await prisma.checklist.update({
    where: { id },
    data: { itemsJson: JSON.stringify(body?.items ?? JSON.parse(checklist.itemsJson)) },
  });
  return json({ checklist: { ...updated, items: JSON.parse(updated.itemsJson) } });
}
