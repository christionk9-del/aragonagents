import { parseStrategyParams } from "@/lib/server/params";
import { prisma } from "@/lib/server/db";
import { error, json, requireAccess } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const presets = await prisma.preset.findMany({
    where: { userId: auth.user!.id },
    orderBy: { updatedAt: "desc" },
  });
  return json({
    presets: presets.map((p) => ({ ...p, params: JSON.parse(p.paramsJson), paramsJson: undefined })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAccess(request);
  if (auth.response) return auth.response;
  const body = (await request.json().catch(() => null)) as
    | { name?: string; params?: Record<string, unknown> }
    | null;
  try {
    const params = parseStrategyParams((body?.params ?? {}) as never);
    const preset = await prisma.preset.create({
      data: {
        userId: auth.user!.id,
        name: body?.name?.trim() || "Untitled preset",
        paramsJson: JSON.stringify(params),
      },
    });
    return json({ preset: { ...preset, params } });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Invalid preset.", 400);
  }
}
