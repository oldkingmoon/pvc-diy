import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4174/";

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(2000);
await page.screenshot({ path: path.join(outDir, "verify-benchmark-1-front.png") });

const stage = await page.locator("#stage").boundingBox();
if (!stage) throw new Error("stage missing");
const cx = stage.x + stage.width * 0.5;
const cy = stage.y + stage.height * 0.55;
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx + 100, cy, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(1000);
const yaw = await page.evaluate(() => window.__pvc.engine.getCameraYaw());
console.log("yaw", yaw);
await page.screenshot({ path: path.join(outDir, "verify-benchmark-2-rotated.png") });

await page.evaluate(() => window.__pvc.engine.resetCamera());
await page.waitForTimeout(600);
await page.click('[data-tab="clasp"]');
await page.waitForTimeout(700);
await page.evaluate(() => {
  const cards = document.querySelector("#cards");
  if (cards) cards.scrollLeft = 0;
});
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(outDir, "verify-benchmark-3-tray.png") });
await browser.close();
if (Math.abs(yaw) < 0.2) throw new Error(`camera did not stay rotated: ${yaw}`);
