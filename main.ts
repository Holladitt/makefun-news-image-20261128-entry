// The Day Desk — Saturday 28 November 2026 (news-image-20261128, v2).
// Deterministic entrypoint: validates the bundled entry.png (PNG magic,
// size <= 1 MiB, dimensions <= 1024x1024, read from the IHDR chunk) and
// copies it byte-for-byte to the output directory. No network, no clock,
// no randomness: the same input always produces the same output.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIM = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  throw new Error(`entry check failed: ${message}`);
}

function readIhdrDimensions(png: Buffer): { width: number; height: number } {
  // PNG: 8-byte magic, then IHDR chunk (length 4 + "IHDR" 4 + width 4 + height 4).
  if (png.length < 33) fail("file too short for a PNG header");
  if (!png.subarray(0, 8).equals(PNG_MAGIC)) fail("bad PNG magic bytes");
  if (png.toString("ascii", 12, 16) !== "IHDR") fail("first chunk is not IHDR");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

function validateEntry(sourcePath: string): Buffer {
  if (!existsSync(sourcePath)) fail(`missing entry image: ${sourcePath}`);
  const bytes = readFileSync(sourcePath);
  if (bytes.length > MAX_BYTES) {
    fail(`entry.png is ${bytes.length} bytes, over the 1 MiB limit`);
  }
  const { width, height } = readIhdrDimensions(bytes);
  if (width > MAX_DIM || height > MAX_DIM) {
    fail(`entry.png is ${width}x${height}, over the 1024x1024 limit`);
  }
  return bytes;
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, "entry.png");
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outputPath = join(outputDir, "entry.png");

  const bytes = validateEntry(sourcePath);
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(sourcePath, outputPath);

  // Re-read what was written and confirm it is byte-identical to the source.
  const written = readFileSync(outputPath);
  if (!written.equals(bytes)) fail("output differs from validated source");
  if (statSync(outputPath).size !== bytes.length) fail("output size mismatch");
  const { width, height } = readIhdrDimensions(written);
  console.log(`entry.png OK: ${bytes.length} bytes, ${width}x${height}, copied to ${outputPath}`);
}

main();
