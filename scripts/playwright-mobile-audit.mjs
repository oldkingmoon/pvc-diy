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
await page.waitForTimeout(1800);
await page.screenshot({ path: path.join(outDir, "verify-1-front-v5.png") });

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
console.log("yaw after drag", yaw);
await page.screenshot({ path: path.join(outDir, "verify-2-rotated-v5.png") });

await page.evaluate(() => window.__pvc.engine.resetCamera());
await page.waitForTimeout(700);

await page.click('[data-tab="lanyard"]');
await page.click('[data-id="lanyard-chain-silver-short"]');
await page.click('[data-tab="charm"]');
await page.click('[data-id="charm-bottle"]');
await page.click('[data-id="charm-coffee"]');
await page.click(".collapse");
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(outDir, "verify-3-chain-minicharms-v6d.png") });

await page.click('[data-tab="charm"]');
await page.click('[data-id="charm-clear"]');
await page.click('[data-tab="lanyard"]');
await page.click('[data-id="lanyard-braid-blue-white"]');
await page.click('[data-tab="charm"]');
await page.click('[data-id="charm-flower"]');
await page.click(".collapse");
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(outDir, "verify-4-lanyard-v6d.png") });

await page.click('[data-tab="clasp"]');
await page.waitForTimeout(500);
await page.evaluate(() => {
  const cards = document.querySelector("#cards");
  if (cards) cards.scrollLeft = 0;
});
await page.screenshot({ path: path.join(outDir, "verify-5-tray-open-v6d.png") });
const aspect = await page.evaluate(() => {
  const canvas = document.querySelector("#stage");
  const rect = canvas.getBoundingClientRect();
  const engine = window.__pvc.engine;
  return {
    cssW: rect.width,
    cssH: rect.height,
    camAspect: engine.camera.aspect,
    canvasW: canvas.width,
    canvasH: canvas.height,
  };
});
console.log("tray aspect", aspect);

await page.click(".collapse");
await page.click('[data-tab="upload"]');
const pngPath = "/tmp/cutout-test.png";
await page.evaluate(async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d9e7c8";
  ctx.fillRect(0, 0, 640, 640);
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.ellipse(320, 340, 150, 170, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2a22";
  ctx.beginPath();
  ctx.arc(270, 310, 16, 0, Math.PI * 2);
  ctx.arc(370, 310, 16, 0, Math.PI * 2);
  ctx.fill();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], "cutout-test.png", { type: "image/png" });
  const input = document.querySelector("#file");
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event("change"));
});
await page.waitForTimeout(2500);
await page.click(".collapse");
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(outDir, "verify-6-cutout-v5.png") });

const pay = await page.locator("text=支付").count();
console.log("payment buttons", pay);
await browser.close();
if (Math.abs(yaw) < 0.2) {
  throw new Error(`camera sprang back or did not rotate, yaw=${yaw}`);
}
if (pay > 0) throw new Error("payment button still present");
