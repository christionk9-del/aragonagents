import { clearSessionCookie } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { error, json, requireUser } from "@/lib/server/http";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth.response;
  const body = (await request.json().catch(() => null)) as { confirm?: string } | null;
  if (body?.confirm !== "DELETE") {
    return error('Type DELETE to confirm account and data deletion.', 400);
  }
  await prisma.user.delete({ where: { id: auth.user.id } });
  const res = json({ ok: true, deleted: true });
  res.cookies.set(clearSessionCookie());
  return res;
}
