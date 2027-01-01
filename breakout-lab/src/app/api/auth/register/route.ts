import { createSession, hashPassword, sessionCookie } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { email?: string; password?: string; displayName?: string }
    | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const displayName = body?.displayName?.trim() || email.split("@")[0] || "Trader";
  if (!email.includes("@") || password.length < 8) {
    return error("Use a valid email and a password of at least 8 characters.", 400);
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return error("An account with that email already exists.", 409);
  const user = await prisma.user.create({
    data: {
      email,
      displayName,
      passwordHash: await hashPassword(password),
      entitlement: { create: { activeAccess: false, source: "none" } },
    },
  });
  const payload = await createSession(user.id);
  const res = json({ id: user.id, email: user.email, displayName: user.displayName, activeAccess: false });
  res.cookies.set(sessionCookie(payload));
  return res;
}
