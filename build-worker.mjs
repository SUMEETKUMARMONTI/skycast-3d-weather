import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = [
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  ...readdirSync("dist/assets").map((file) => "/assets/" + file),
];
const source = readFileSync("worker.js", "utf8");
const hash = createHash("sha256").update(source);
for (const url of assets) hash.update(readFileSync("dist" + url));
writeFileSync(
  "dist/sw.js",
  source
    .replace('"PRECACHE"', JSON.stringify(assets))
    .replace("VERSION", hash.digest("hex").slice(0, 16)),
);
