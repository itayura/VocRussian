/**
 * Upload Privyetik visual & audio media to the public `privyetik-media` Supabase Storage bucket.
 * Usage:
 *   $env:SUPABASE_SECRET_KEY="..."
 *   npm run media:upload
 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const SUPABASE_URL = process.env.SUPABASE_URL || "https://bghuansvungabgsbxqjh.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = process.env.SUPABASE_MEDIA_BUCKET || "privyetik-media";
const DRY_RUN = process.argv.includes("--dry-run");

function walkFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, exts));
    else if (exts.some(ext => entry.name.endsWith(ext))) results.push(full);
  }
  return results;
}

function contentTypeFor(file) {
  if (file.endsWith(".webp")) return "image/webp";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".mp3")) return "audio/mpeg";
  if (file.endsWith(".ogg") || file.endsWith(".opus")) return "audio/ogg";
  return "application/octet-stream";
}

async function uploadFile(localPath, objectKey) {
  const endpoint = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectKey}`;
  const body = fs.readFileSync(localPath);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_KEY}`,
      apikey: SERVICE_KEY,
      "Content-Type": contentTypeFor(localPath),
      "Cache-Control": "31536000",
      "x-upsert": "true"
    },
    body
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Upload failed (${res.status}) for ${objectKey}: ${msg}`);
  }
}

async function main() {
  const memoryRoot = path.join(root, "assets/images/words/memory");
  const audioRoot = path.join(root, "assets/audio");
  const visualFiles = walkFiles(memoryRoot, [".webp"]);
  const audioFiles = walkFiles(audioRoot, [".mp3", ".ogg", ".opus"]);

  console.log(`Found ${visualFiles.length} visual WebPs and ${audioFiles.length} audio clips.`);
  if (DRY_RUN) {
    console.log("Dry run complete. Public base URL will be:");
    console.log(`  ${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/visuals`);
    return;
  }
  if (!SERVICE_KEY) {
    console.error("Missing SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY). Pass --dry-run to preview.");
    process.exit(1);
  }

  let uploaded = 0;
  for (const file of visualFiles) {
    const rel = path.relative(memoryRoot, file).replace(/\\/g, "/");
    await uploadFile(file, `visuals/${rel}`);
    uploaded++;
    if (uploaded % 100 === 0) console.log(`Uploaded ${uploaded}/${visualFiles.length} visuals...`);
  }
  for (const file of audioFiles) {
    const rel = path.relative(audioRoot, file).replace(/\\/g, "/");
    await uploadFile(file, `audio/${rel}`);
  }

  const publicVisualBase = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/visuals`;
  console.log("Upload complete! Now update the runtime manifest with:");
  console.log(`  node scripts/write-visual-runtime-manifest.js --asset-root assets/images/words/memory --base-path ${publicVisualBase}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
