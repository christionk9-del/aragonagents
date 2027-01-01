import { NextResponse } from "next/server";
import { getUserFromToken, SESSION_COOKIE } from "./auth";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function error(message: string, status: number) {
  return json({ error: message }, status);
}

export async function requireUser(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`));
  const raw = match ? decodeURIComponent(match[1]) : undefined;
  const user = await getUserFromToken(raw);
  if (!user) return { user: null, response: error("Authentication required.", 401) };
  return { user, response: null };
}

export async function requireAccess(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth;
  if (!auth.user.entitlement?.activeAccess) {
    return {
      user: auth.user,
      response: error("Active access required. Complete test-mode checkout first.", 402),
    };
  }
  return auth;
}

export function ownedOrNotFound<T extends { userId: string }>(
  record: T | null,
  userId: string,
): T | null {
  if (!record) return null;
  if (record.userId !== userId) return null;
  return record;
}
