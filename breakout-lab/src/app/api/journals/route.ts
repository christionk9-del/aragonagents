import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const journals = await prisma.journalEntry.findMany({
    where: { userId: auth.user!.id },
    orderBy: { updatedAt: "desc" },
  });
  return json({ journals });
}

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as
    | { title?: string; body?: string; runId?: string; tradeId?: string }
    | null;
  if (!body?.title?.trim() || !body.body?.trim()) return error("Title and body are required.", 400);
  if (body.runId) {
    const run = ownedOrNotFound(await prisma.run.findUnique({ where: { id: body.runId } }), auth.user!.id);
    if (!run) return error("Run not found.", 404);
  }
  const journal = await prisma.journalEntry.create({
    data: {
      userId: auth.user!.id,
      title: body.title.trim(),
      body: body.body.trim(),
      runId: body.runId,
      tradeId: body.tradeId,
    },
  });
  return json({ journal });
}
