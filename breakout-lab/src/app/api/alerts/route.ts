import { alertFingerprint } from "@/lib/strategy/engine";
import { prisma } from "@/lib/server/db";
import { error, json, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const alerts = await prisma.alert.findMany({
    where: { userId: auth.user!.id },
    orderBy: { createdAt: "desc" },
  });
  return json({ alerts });
}

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as
    | {
        instrument?: string;
        timeframe?: string;
        side?: string;
        signalTime?: string;
        presetKey?: string;
        message?: string;
      }
    | null;
  if (!body?.instrument || !body.timeframe || !body.side || !body.signalTime) {
    return error("instrument, timeframe, side, and signalTime are required.", 400);
  }
  const fingerprint = alertFingerprint({
    instrument: body.instrument,
    timeframe: body.timeframe,
    side: body.side,
    signalTime: body.signalTime,
    presetKey: body.presetKey ?? "manual",
  });
  const existing = await prisma.alert.findUnique({
    where: { userId_fingerprint: { userId: auth.user!.id, fingerprint } },
  });
  if (existing) {
    return json({ alert: existing, duplicate: true }, 200);
  }
  const alert = await prisma.alert.create({
    data: {
      userId: auth.user!.id,
      fingerprint,
      instrument: body.instrument,
      timeframe: body.timeframe,
      side: body.side,
      signalTime: body.signalTime,
      message: body.message?.trim() || "Manual alert log",
    },
  });
  return json({ alert, duplicate: false });
}
