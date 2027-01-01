import { prisma } from "@/lib/server/db";
import { json, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const checklists = await prisma.checklist.findMany({
    where: { userId: auth.user!.id },
    orderBy: { updatedAt: "desc" },
  });
  return json({
    checklists: checklists.map((c) => ({ ...c, items: JSON.parse(c.itemsJson), itemsJson: undefined })),
  });
}
