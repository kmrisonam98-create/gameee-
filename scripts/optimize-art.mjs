// Generate the responsive WebP variants shipped with the app. Keep full
// resolution originals for share cards, large screens and social previews.
import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
const dir = "public/art";
await mkdir(dir + "/sizes", { recursive: true });
for (const file of await readdir(dir)) {
  if (!file.endsWith(".webp")) continue;
  for (const width of [384, 768]) {
    await sharp(dir + "/" + file)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width === 384 ? 79 : 84, effort: 5 })
      .toFile(dir + "/sizes/" + width + "-" + file);
  }
}
