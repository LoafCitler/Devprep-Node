// Copies only public frontend assets into ./public for Vercel static serving,
// so backend source files (server.js, db.js, schema.postgres.sql, etc.) are never exposed.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT_DIR = path.join(ROOT, "public");

const PUBLIC_FILES = [
  "index.html",
  "mobile.html",
  "styles.css",
  "client.js",
  "arena-problems.js",
  "opportunities-data.js",
  "interview-app.js",
  "favicon.svg",
  "manifest.webmanifest",
  "sw.js",
];

const PUBLIC_DIRS = ["icons"];

const VERSIONED_ASSETS = [
  "styles.css",
  "client.js",
  "arena-problems.js",
  "opportunities-data.js",
  "interview-app.js",
];

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const dir of PUBLIC_DIRS) {
  const srcDir = path.join(ROOT, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(OUT_DIR, dir), { recursive: true });
  }
}

const hashes = {};
for (const file of PUBLIC_FILES) {
  const src = path.join(ROOT, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required public asset: ${file}`);
  }
  const dest = path.join(OUT_DIR, file);
  fs.copyFileSync(src, dest);
  if (VERSIONED_ASSETS.includes(file)) {
    hashes[file] = crypto
      .createHash("sha256")
      .update(fs.readFileSync(src))
      .digest("hex")
      .slice(0, 8);
  }
}

// Bust mobile browser caches (e.g. Opera Mobile) whenever CSS/JS changes.
const outIndexPath = path.join(OUT_DIR, "index.html");
let indexHtml = fs.readFileSync(outIndexPath, "utf8");
for (const [asset, hash] of Object.entries(hashes)) {
  const escaped = asset.replace(/\./g, "\\.");
  indexHtml = indexHtml.replace(
    new RegExp(`(href|src)=["']${escaped}["']`, "g"),
    `$1="${asset}?v=${hash}"`
  );
}
fs.writeFileSync(outIndexPath, indexHtml, "utf8");

// Stamp ./public/sw.js with a build-specific cache version and exact ?v=<hash> asset URLs
// so offline precache matches index.html requests and old caches are evicted on every deploy.
const outSwPath = path.join(OUT_DIR, "sw.js");
let swCode = fs.readFileSync(outSwPath, "utf8");
for (const [asset, hash] of Object.entries(hashes)) {
  const escaped = asset.replace(/\./g, "\\.");
  swCode = swCode.replace(
    new RegExp(`"/${escaped}"`, "g"),
    `"/${asset}?v=${hash}"`
  );
}
const swVersionHash = crypto
  .createHash("sha256")
  .update(indexHtml)
  .update(fs.readFileSync(path.join(OUT_DIR, "manifest.webmanifest")))
  .update(swCode)
  .digest("hex")
  .slice(0, 8);
swCode = swCode.replace(
  /const CACHE_VERSION = "[^"]+";/,
  `const CACHE_VERSION = "devprep-pwa-${swVersionHash}";`
);
fs.writeFileSync(outSwPath, swCode, "utf8");

console.log(`Copied ${PUBLIC_FILES.length} static assets to ./public (cache-busted ${VERSIONED_ASSETS.length} assets, sw=${swVersionHash})`);
