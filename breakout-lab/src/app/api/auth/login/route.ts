import { createSession, sessionCookie, verifyPassword } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; password?: string }
    | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const user = await prisma.user.findUnique({
    where: { email },
    include: { entitlement: true },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return error("Invalid email or password.", 401);
  }
  const payload = await createSession(user.id);
  const res = json({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    activeAccess: Boolean(user.entitlement?.activeAccess),
  });
  res.cookies.set(sessionCookie(payload));
  return res;
}
