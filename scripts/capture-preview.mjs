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
await new Promise((r) => setTimeout(r, 2800));
await page.screenshot({ path: `${outDir}/diy_default_5cm_pvc_dog.png` });

await page.click('[data-tab="upload"]');
await new Promise((r) => setTimeout(r, 250));
await page.click('[data-pane="board"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-board="board-iridescent"]');
await new Promise((r) => setTimeout(r, 700));
await page.screenshot({ path: `${outDir}/diy_iridescent_board_color.png` });

await page.click('[data-board="board-neon-yellow"]');
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: `${outDir}/diy_neon_yellow_board.png` });

await page.click('[data-tab="upload"]');
await page.click('[data-tab="clasp"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-group="carabiner"]');
await page.click('[data-id="clasp-carabiner-blue"]');
await page.click('[data-tab="lanyard"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-group="braid"]');
await page.click('[data-id="lanyard-braid-blue-white"]');
await page.click('[data-tab="charm"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-id="charm-flower"]');
await page.click('[data-id="charm-sushi"]');
await page.click('[data-id="charm-bottle"]');
await new Promise((r) => setTimeout(r, 2600));
await page.screenshot({ path: `${outDir}/diy_parallel_strands_from_top_clasp.png` });

const box = await page.$eval("#stage", (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});
const start = { x: box.x + box.w * 0.46, y: box.y + box.h * 0.55 };
await page.mouse.move(start.x, start.y);
await page.mouse.down();
await page.mouse.move(start.x + 80, start.y + 36, { steps: 12 });
await new Promise((r) => setTimeout(r, 90));
await page.screenshot({ path: `${outDir}/diy_mid_swing_parallel_physics.png` });
await page.mouse.up();

console.log("screenshots saved");
await browser.close();
