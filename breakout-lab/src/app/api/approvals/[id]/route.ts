import { prisma } from "@/lib/server/db";
import { error, json, ownedOrNotFound, requireAccess } from "@/lib/server/http";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const approval = ownedOrNotFound(await prisma.approval.findUnique({ where: { id } }), auth.user!.id);
  if (!approval) return error("Approval not found.", 404);
  const body = (await request.json().catch(() => null)) as
    | { status?: "approved" | "rejected"; reason?: string }
    | null;
  if (body?.status !== "approved" && body?.status !== "rejected") {
    return error("status must be approved or rejected.", 400);
  }
  const updated = await prisma.approval.update({
    where: { id },
    data: {
      status: body.status,
      reason: body.reason?.trim() || "",
      decidedAt: new Date(),
    },
  });
  return json({ approval: updated });
}
