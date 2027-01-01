import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { error } from "@/lib/server/http";

const ALLOWED: Record<string, string> = {
  "beginner-guide": "Beginner-Guide.md",
  "strategy-rulebook": "Strategy-Rulebook.md",
  "risk-sizing-worksheet": "Risk-Sizing-Worksheet.md",
  troubleshooting: "Troubleshooting-Guide.md",
  "testing-plan": "Structured-Testing-Plan.md",
};

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const file = ALLOWED[slug];
  if (!file) return error("Document not found.", 404);
  const path = join(process.cwd(), "docs", "customer", file);
  try {
    const text = await readFile(path, "utf8");
    return new Response(text, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${file}"`,
      },
    });
  } catch {
    return error("Document not found.", 404);
  }
}
