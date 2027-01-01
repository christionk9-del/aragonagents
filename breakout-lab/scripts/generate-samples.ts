import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allSyntheticFiles } from "../src/lib/sample-data";

const out = join(process.cwd(), "public", "samples");
mkdirSync(out, { recursive: true });
for (const file of allSyntheticFiles()) {
  writeFileSync(join(out, file.filename), file.contents);
  console.log(`wrote ${file.filename}`);
}
