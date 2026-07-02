/* =============================================================
   AR FAMILY GROUP — PWA icon generator
   -------------------------------------------------------------
   Reads:
     public/icons/app-icon.svg            (any-purpose icon)
     public/icons/app-icon-maskable.svg   (maskable, full-bleed)

   Writes (PNG):
     public/icons/icon-72x72.png   .. icon-512x512.png
     public/icons/maskable-icon-192x192.png
     public/icons/maskable-icon-512x512.png
     public/icons/apple-touch-icon.png  (180)

   Run:
     npm install --save-dev sharp
     node scripts/generate-icons.mjs
   ============================================================= */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import sharp from "sharp";

const here    = dirname(fileURLToPath(import.meta.url));
const iconDir = resolve(here, "..", "public", "icons");

const ANY_SIZES      = [72, 96, 128, 144, 152, 180, 192, 256, 384, 512];
const MASKABLE_SIZES = [192, 512];

async function svgToPng(svgPath, size, outName) {
  const svg = await readFile(svgPath);
  const out = resolve(iconDir, outName);
  await sharp(svg, { density: 384 })
    .resize(size, size, { fit: "contain", background: { r: 6, g: 27, b: 58, alpha: 1 } })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log("  ✓", outName);
}

async function run() {
  await mkdir(iconDir, { recursive: true });
  const any = resolve(iconDir, "app-icon.svg");
  const msk = resolve(iconDir, "app-icon-maskable.svg");

  console.log("Generating any-purpose icons:");
  for (const s of ANY_SIZES) {
    await svgToPng(any, s, `icon-${s}x${s}.png`);
  }

  console.log("Generating maskable icons:");
  for (const s of MASKABLE_SIZES) {
    await svgToPng(msk, s, `maskable-icon-${s}x${s}.png`);
  }

  console.log("Generating apple-touch-icon (180x180):");
  await svgToPng(any, 180, "apple-touch-icon.png");

  console.log("\nAll icons written to:", iconDir);
}

run().catch((err) => {
  console.error("Icon generation failed:", err);
  process.exit(1);
});
