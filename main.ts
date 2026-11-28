import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const src = join(here, "entry.png");

// Validate the source image before copying: it must exist, be a real PNG
// (8-byte PNG signature), and fit the 1 MiB deliverable limit.
if (!existsSync(src)) {
  throw new Error(`entry.png not found at ${src}`);
}
const stat = statSync(src);
const MAX_BYTES = 1048576;
if (stat.size > MAX_BYTES) {
  throw new Error(`entry.png is ${stat.size} bytes, over the 1 MiB (${MAX_BYTES} byte) limit`);
}
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const head = readFileSync(src).subarray(0, 8);
if (head.length < 8 || !head.equals(PNG_MAGIC)) {
  throw new Error(`entry.png is not a valid PNG (bad magic bytes)`);
}
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, "entry.png"));
