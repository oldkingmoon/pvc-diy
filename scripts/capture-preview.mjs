import puppeteer from "puppeteer-core";
import fs from "node:fs";

const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  headless: "new",
  args: [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
  ],
});
const page = await browser.newPage();
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle0", timeout: 30000 });
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${outDir}/diy_default_pvc_dog_charm.png` });

await page.click('[data-tab="clasp"]');
await new Promise((r) => setTimeout(r, 300));
await page.click('[data-group="carabiner"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-id="clasp-carabiner-coral"]');
await page.click('[data-tab="lanyard"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-group="braid"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-id="lanyard-braid-blue-orange"]');
await page.click('[data-tab="charm"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-id="charm-bottle"]');
await page.click('[data-id="charm-coffee"]');
await page.click('[data-id="charm-tag"]');
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: `${outDir}/diy_stacked_charms_tray_live_price.png` });

const box = await page.$eval("#stage", (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});
const start = { x: box.x + box.w * 0.48, y: box.y + box.h * 0.58 };
await page.mouse.move(start.x, start.y);
await page.mouse.down();
await page.mouse.move(start.x + 90, start.y + 40, { steps: 12 });
await new Promise((r) => setTimeout(r, 80));
await page.screenshot({ path: `${outDir}/diy_mid_swing_physics_drag.png` });
await page.mouse.up();

await page.click(".pay");
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: `${outDir}/checkout_no_size_thickness.png` });
await page.click("#pay-now");
await new Promise((r) => setTimeout(r, 1800));
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${outDir}/order_progress_factory_package.png` });
await page.evaluate(() => {
  const factory = document.querySelector("#factory");
  factory?.scrollIntoView({ block: "start" });
});
await new Promise((r) => setTimeout(r, 300));
await page.screenshot({ path: `${outDir}/order_factory_package_detail.png` });

const price = await page.evaluate(() => document.querySelector(".pay")?.textContent);
console.log("price after stack", price);
await browser.close();
console.log("screenshots saved");
