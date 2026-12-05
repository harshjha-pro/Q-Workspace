// Post-build: list every exported page and static asset so the service worker
// can precache the whole app for offline use.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
const out = new URL("../out/", import.meta.url).pathname;
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push("/" + relative(out, p).split("\\").join("/")); } };
walk(out);
const pages = files.filter((f) => f.endsWith("/index.html") && !f.startsWith("/_next/")).map((f) => f.replace(/index\.html$/, ""));
const assets = files.filter((f) => f.startsWith("/_next/static/") && /\.(js|css|woff2)$/.test(f));
const version = Date.now().toString(36);
writeFileSync(join(out, "precache.json"), JSON.stringify({ version, pages, assets }));
console.log(`precache.json: ${pages.length} pages, ${assets.length} assets`);
