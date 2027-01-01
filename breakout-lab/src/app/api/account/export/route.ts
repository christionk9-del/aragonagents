import JSZip from "jszip";
import { prisma } from "@/lib/server/db";
import { requireUser } from "@/lib/server/http";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.user) return auth.response;
  const userId = auth.user.id;
  const [datasets, presets, runs, alerts, journals, approvals, checklists, notes, entitlement] =
    await Promise.all([
      prisma.dataset.findMany({ where: { userId } }),
      prisma.preset.findMany({ where: { userId } }),
      prisma.run.findMany({ where: { userId } }),
      prisma.alert.findMany({ where: { userId } }),
      prisma.journalEntry.findMany({ where: { userId } }),
      prisma.approval.findMany({ where: { userId } }),
      prisma.checklist.findMany({ where: { userId } }),
      prisma.note.findMany({ where: { userId } }),
      prisma.entitlement.findUnique({ where: { userId } }),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    product: "ARAGON Breakout Lab",
    user: { id: auth.user.id, email: auth.user.email, displayName: auth.user.displayName },
    entitlement,
    datasets,
    presets,
    runs,
    alerts,
    journals,
    approvals,
    checklists,
    notes,
  };

  const url = new URL(request.url);
  if (url.searchParams.get("format") === "json") {
    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="aragon-breakout-lab-export.json"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const zip = new JSZip();
  zip.file("export.json", JSON.stringify(payload, null, 2));
  const buf = await zip.generateAsync({ type: "nodebuffer" });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="aragon-breakout-lab-export.zip"',
      "Cache-Control": "private, no-store",
    },
  });
}
