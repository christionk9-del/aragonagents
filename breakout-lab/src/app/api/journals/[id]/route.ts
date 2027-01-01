import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const journal = ownedOrNotFound(
    await prisma.journalEntry.findUnique({ where: { id } }),
    auth.user!.id,
  );
  if (!journal) return error("Journal not found.", 404);
  const body = (await request.json().catch(() => null)) as { title?: string; body?: string } | null;
  const updated = await prisma.journalEntry.update({
    where: { id },
    data: {
      title: body?.title?.trim() || journal.title,
      body: body?.body?.trim() || journal.body,
    },
  });
  return json({ journal: updated });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const journal = ownedOrNotFound(
    await prisma.journalEntry.findUnique({ where: { id } }),
    auth.user!.id,
  );
  if (!journal) return error("Journal not found.", 404);
  await prisma.journalEntry.delete({ where: { id } });
  return json({ ok: true });
}
