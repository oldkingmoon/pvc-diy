import puppeteer from "puppeteer-core";
import fs from "node:fs";
import zlib from "node:zlib";

const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const W = 512;
const H = 512;
const photo = Buffer.alloc(W * H * 4);
const mask = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    photo[i] = 36;
    photo[i + 1] = 92;
    photo[i + 2] = 148;
    photo[i + 3] = 255;
    const inBody = x > 190 && x < 322 && y > 210 && y < 390;
    const inHead = (x - 256) ** 2 + (y - 168) ** 2 < 52 ** 2;
    const subject = inBody || inHead;
    if (subject) {
      photo[i] = inHead ? 232 : 214;
      photo[i + 1] = inHead ? 176 : 78;
      photo[i + 2] = inHead ? 92 : 68;
    }
    mask[i] = subject ? 255 : 0;
    mask[i + 1] = subject ? 255 : 0;
    mask[i + 2] = subject ? 255 : 0;
    mask[i + 3] = 255;
  }
}
const photoPath = "/tmp/cutout-photo.png";
fs.writeFileSync(photoPath, encodePng(W, H, photo));
const maskPng = encodePng(W, H, mask);
const maskDataUrl = `data:image/png;base64,${maskPng.toString("base64")}`;

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  headless: "new",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on("request", (req) => {
  if (req.url().includes("/api/cutout")) {
    req.respond({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        width: W,
        height: H,
        mask_png: maskDataUrl,
        bbox: [190, 116, 322, 390],
        lite: 1,
      }),
    });
    return;
  }
  req.continue();
});
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle0", timeout: 30000 });
await new Promise((r) => setTimeout(r, 1200));
await page.click('[data-tab="upload"]');
await new Promise((r) => setTimeout(r, 200));
const input = await page.$("#file");
await input.uploadFile(photoPath);
await new Promise((r) => setTimeout(r, 1800));
await page.screenshot({ path: `${outDir}/bugfix_cutout_background_removed.png` });

await page.click('[data-tab="clasp"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-group="carabiner"]');
await page.click('[data-id="clasp-carabiner-pink"]');
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: `${outDir}/bugfix_pink_carabiner_connected_gate.png` });

await page.click('[data-tab="upload"]');
await new Promise((r) => setTimeout(r, 200));
await page.click('[data-pane="board"]');
await page.click('[data-board="board-neon-yellow"]');
await new Promise((r) => setTimeout(r, 700));
await page.screenshot({ path: `${outDir}/bugfix_yellow_board_acrylic_border.png` });

const alphaStats = await page.evaluate(() => {
  const art = window.__pvc.engine.getArtwork();
  let opaque = 0;
  let clear = 0;
  for (let i = 3; i < art.data.length; i += 4) {
    if (art.data[i] > 200) opaque++;
    else if (art.data[i] < 20) clear++;
  }
  return { opaque, clear, w: art.width, h: art.height };
});
console.log("artwork alpha", alphaStats);
await browser.close();
