// node screenshot.mjs <route> [width]   ->  temporary-screenshots/
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "temporary-screenshots";
const raw = process.argv[2] ?? "en";
const route = raw.startsWith("/") ? raw : `/${raw}`;
const widths = process.argv[3] ? [Number(process.argv[3])] : [1440, 380];

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height: Number(process.env.SHOT_HEIGHT) || (width < 700 ? 844 : 900) } });
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
  const name = `${route.replace(/\//g, "_") || "_root"}@${width}.png`;
  await page.screenshot({ path: `${OUT}/${name}`, fullPage: process.env.FULL === "1" });
  console.log(`${OUT}/${name}`);
  await page.close();
}
await browser.close();
