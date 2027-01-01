import { prisma } from "@/lib/server/db";
import { json, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const approvals = await prisma.approval.findMany({
    where: { userId: auth.user!.id },
    orderBy: { createdAt: "desc" },
  });
  return json({
    approvals: approvals.map((a) => ({ ...a, signal: JSON.parse(a.signalJson), signalJson: undefined })),
  });
}
