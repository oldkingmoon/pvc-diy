import type { RgbaImage } from "../types";

export type DemoArtworkId = "dog" | "cat" | "bear";

export const DEMO_ARTWORKS: { id: DemoArtworkId; label: string }[] = [
  { id: "dog", label: "示例小狗" },
  { id: "cat", label: "示例小猫" },
  { id: "bear", label: "示例小熊" },
];

export function createDemoArtwork(id: DemoArtworkId, size = 512): RgbaImage {
  const data = new Uint8ClampedArray(size * size * 4);
  const img: RgbaImage = { width: size, height: size, data };
  if (id === "dog") drawDog(img);
  else if (id === "cat") drawCat(img);
  else drawBear(img);
  return img;
}

function drawDog(img: RgbaImage): void {
  const s = img.width;
  fillEllipse(img, s * 0.5, s * 0.34, s * 0.22, s * 0.2, [232, 64, 64, 255]);
  fillEllipse(img, s * 0.28, s * 0.3, s * 0.1, s * 0.14, [232, 64, 64, 255]);
  fillEllipse(img, s * 0.72, s * 0.3, s * 0.1, s * 0.14, [232, 64, 64, 255]);
  fillEllipse(img, s * 0.5, s * 0.68, s * 0.24, s * 0.26, [255, 214, 64, 255]);
  fillRect(img, s * 0.34, s * 0.5, s * 0.32, s * 0.1, [70, 110, 230, 255]);
  fillCircle(img, s * 0.42, s * 0.32, s * 0.028, [30, 30, 30, 255]);
  fillCircle(img, s * 0.58, s * 0.32, s * 0.028, [30, 30, 30, 255]);
  fillEllipse(img, s * 0.5, s * 0.4, s * 0.045, s * 0.03, [40, 160, 90, 255]);
  strokeSmile(img, s * 0.5, s * 0.44, s * 0.07);
  drawStar(img, s * 0.5, s * 0.7, s * 0.035, [40, 40, 40, 255]);
  scribble(img, s * 0.42, s * 0.62, "汪");
}

function drawCat(img: RgbaImage): void {
  const s = img.width;
  fillTriangle(img, s * 0.3, s * 0.28, s * 0.38, s * 0.08, s * 0.46, s * 0.28, [255, 168, 72, 255]);
  fillTriangle(img, s * 0.54, s * 0.28, s * 0.62, s * 0.08, s * 0.7, s * 0.28, [255, 168, 72, 255]);
  fillEllipse(img, s * 0.5, s * 0.36, s * 0.24, s * 0.2, [255, 186, 92, 255]);
  fillEllipse(img, s * 0.5, s * 0.7, s * 0.22, s * 0.24, [120, 210, 170, 255]);
  fillCircle(img, s * 0.42, s * 0.34, s * 0.03, [40, 40, 40, 255]);
  fillCircle(img, s * 0.58, s * 0.34, s * 0.03, [40, 40, 40, 255]);
  fillTriangle(img, s * 0.5, s * 0.4, s * 0.47, s * 0.44, s * 0.53, s * 0.44, [230, 90, 110, 255]);
  strokeSmile(img, s * 0.5, s * 0.46, s * 0.06);
  scribble(img, s * 0.43, s * 0.66, "喵");
}

function drawBear(img: RgbaImage): void {
  const s = img.width;
  fillCircle(img, s * 0.32, s * 0.22, s * 0.1, [196, 132, 74, 255]);
  fillCircle(img, s * 0.68, s * 0.22, s * 0.1, [196, 132, 74, 255]);
  fillEllipse(img, s * 0.5, s * 0.36, s * 0.24, s * 0.22, [214, 150, 88, 255]);
  fillEllipse(img, s * 0.5, s * 0.7, s * 0.23, s * 0.24, [90, 150, 230, 255]);
  fillEllipse(img, s * 0.5, s * 0.42, s * 0.1, s * 0.08, [240, 210, 170, 255]);
  fillCircle(img, s * 0.42, s * 0.33, s * 0.028, [40, 30, 24, 255]);
  fillCircle(img, s * 0.58, s * 0.33, s * 0.028, [40, 30, 24, 255]);
  fillCircle(img, s * 0.5, s * 0.41, s * 0.025, [70, 40, 30, 255]);
  strokeSmile(img, s * 0.5, s * 0.46, s * 0.055);
  scribble(img, s * 0.43, s * 0.66, "熊");
}

function setPx(img: RgbaImage, x: number, y: number, rgba: number[]): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= img.width || iy >= img.height) return;
  const i = (iy * img.width + ix) * 4;
  img.data[i] = rgba[0];
  img.data[i + 1] = rgba[1];
  img.data[i + 2] = rgba[2];
  img.data[i + 3] = rgba[3];
}

function fillCircle(img: RgbaImage, cx: number, cy: number, r: number, rgba: number[]): void {
  fillEllipse(img, cx, cy, r, r, rgba);
}

function fillEllipse(img: RgbaImage, cx: number, cy: number, rx: number, ry: number, rgba: number[]): void {
  const minX = Math.floor(cx - rx - 1);
  const maxX = Math.ceil(cx + rx + 1);
  const minY = Math.floor(cy - ry - 1);
  const maxY = Math.ceil(cy + ry + 1);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const d = nx * nx + ny * ny;
      if (d <= 1) setPx(img, x, y, rgba);
      else if (d < 1.08) setPx(img, x, y, [rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * (1.08 - d) / 0.08)]);
    }
  }
}

function fillRect(img: RgbaImage, x: number, y: number, w: number, h: number, rgba: number[]): void {
  for (let yy = Math.floor(y); yy < y + h; yy++) {
    for (let xx = Math.floor(x); xx < x + w; xx++) setPx(img, xx, yy, rgba);
  }
}

function fillTriangle(img: RgbaImage, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, rgba: number[]): void {
  const minX = Math.floor(Math.min(x1, x2, x3));
  const maxX = Math.ceil(Math.max(x1, x2, x3));
  const minY = Math.floor(Math.min(y1, y2, y3));
  const maxY = Math.ceil(Math.max(y1, y2, y3));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (pointInTri(x + 0.5, y + 0.5, x1, y1, x2, y2, x3, y3)) setPx(img, x, y, rgba);
    }
  }
}

function pointInTri(px: number, py: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): boolean {
  const d1 = sign(px, py, x1, y1, x2, y2);
  const d2 = sign(px, py, x2, y2, x3, y3);
  const d3 = sign(px, py, x3, y3, x1, y1);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function sign(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  return (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
}

function strokeSmile(img: RgbaImage, cx: number, cy: number, r: number): void {
  for (let a = 0.15; a < Math.PI - 0.15; a += 0.04) {
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.7;
    fillCircle(img, x, y, 2.2, [40, 40, 40, 255]);
  }
}

function drawStar(img: RgbaImage, cx: number, cy: number, r: number, rgba: number[]): void {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    fillCircle(img, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, rgba);
  }
  fillCircle(img, cx, cy, 2.2, rgba);
}

function scribble(img: RgbaImage, x: number, y: number, _label: string): void {
  for (let i = 0; i < 18; i++) {
    fillCircle(img, x + (i % 6) * 5, y + Math.floor(i / 6) * 6, 1.6, [50, 50, 50, 220]);
  }
}
