// Renders the waveform logo into PWA icons with the preinstalled Chromium.
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bars = [[4,15,10],[11,9,22],[18,3,34],[25,9,22],[32,15,10]];
const svg = (pad, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="512" height="512">
<rect width="40" height="40" ${bg === "round" ? 'rx="9"' : ""} fill="#0b1a3a"/>
<g transform="translate(${pad} ${pad}) scale(${(40 - 2 * pad) / 40})">${bars.map(([x,y,h]) => `<rect x="${x}" y="${y}" width="4.5" height="${h}" rx="2.25" fill="#3b86f5"/>`).join("")}</g></svg>`;
const out = process.argv[2];
const browser = await chromium.launch();
const page = await browser.newPage();
const shots = [["icon-512.png",512,7,"square"],["icon-192.png",192,7,"square"],["maskable-512.png",512,11,"square"],["apple-touch-icon.png",180,8,"square"]];
for (const [name,size,pad] of shots) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${svg(pad).replace('width="512" height="512"',`width="${size}" height="${size}"`)}</body></html>`);
  await page.screenshot({ path: `${out}/${name}`, omitBackground: false });
}
await browser.close();
