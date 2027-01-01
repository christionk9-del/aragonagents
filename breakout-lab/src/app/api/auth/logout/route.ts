import { clearSessionCookie, destroySession, SESSION_COOKIE } from "@/lib/server/auth";
import { json } from "@/lib/server/http";

export async function POST(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`));
  await destroySession(match ? decodeURIComponent(match[1]) : undefined);
  const res = json({ ok: true });
  res.cookies.set(clearSessionCookie());
  return res;
}
