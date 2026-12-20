import type { RgbaImage } from "../types";

export type DemoArtworkId = "dog" | "cat" | "bear";

export const DEMO_ARTWORKS: { id: DemoArtworkId; label: string }[] = [
  { id: "dog", label: "示例小狗" },
  { id: "cat", label: "示例小猫" },
  { id: "bear", label: "示例小熊" },
];

export function createDemoArtwork(id: DemoArtworkId, size = 768): RgbaImage {
  const data = new Uint8ClampedArray(size * size * 4);
  const img: RgbaImage = { width: size, height: size, data };
  if (id === "dog") drawDog(img);
  else if (id === "cat") drawCat(img);
  else drawBear(img);
  inkOutline(img);
  return img;
}

function drawDog(img: RgbaImage): void {
  const s = img.width;
  fillEllipse(img, s * 0.5, s * 0.62, s * 0.23, s * 0.22, [255, 214, 92, 255]);
  fillEllipse(img, s * 0.5, s * 0.4, s * 0.24, s * 0.22, [255, 196, 120, 255]);
  fillEllipse(img, s * 0.28, s * 0.34, s * 0.09, s * 0.14, [232, 120, 72, 255]);
  fillEllipse(img, s * 0.72, s * 0.34, s * 0.09, s * 0.14, [232, 120, 72, 255]);
  fillEllipse(img, s * 0.5, s * 0.46, s * 0.1, s * 0.08, [255, 232, 206, 255]);
  fillCircle(img, s * 0.42, s * 0.38, s * 0.028, [42, 32, 28, 255]);
  fillCircle(img, s * 0.58, s * 0.38, s * 0.028, [42, 32, 28, 255]);
  fillCircle(img, s * 0.428, s * 0.372, s * 0.01, [255, 255, 255, 255]);
  fillCircle(img, s * 0.588, s * 0.372, s * 0.01, [255, 255, 255, 255]);
  fillEllipse(img, s * 0.5, s * 0.45, s * 0.035, s * 0.026, [60, 42, 38, 255]);
  strokeSmile(img, s * 0.5, s * 0.49, s * 0.055);
  fillEllipse(img, s * 0.38, s * 0.44, s * 0.035, s * 0.02, [255, 150, 140, 180]);
  fillEllipse(img, s * 0.62, s * 0.44, s * 0.035, s * 0.02, [255, 150, 140, 180]);
  fillRect(img, s * 0.36, s * 0.56, s * 0.28, s * 0.08, [86, 132, 214, 255]);
  fillCircle(img, s * 0.5, s * 0.7, s * 0.03, [232, 86, 78, 255]);
}

function drawCat(img: RgbaImage): void {
  const s = img.width;
  fillTriangle(img, s * 0.3, s * 0.3, s * 0.36, s * 0.1, s * 0.46, s * 0.28, [255, 176, 92, 255]);
  fillTriangle(img, s * 0.54, s * 0.28, s * 0.64, s * 0.1, s * 0.7, s * 0.3, [255, 176, 92, 255]);
  fillTriangle(img, s * 0.34, s * 0.28, s * 0.37, s * 0.16, s * 0.43, s * 0.27, [255, 214, 186, 255]);
  fillTriangle(img, s * 0.57, s * 0.27, s * 0.63, s * 0.16, s * 0.66, s * 0.28, [255, 214, 186, 255]);
  fillEllipse(img, s * 0.5, s * 0.4, s * 0.23, s * 0.2, [255, 196, 120, 255]);
  fillEllipse(img, s * 0.5, s * 0.66, s * 0.2, s * 0.2, [120, 196, 168, 255]);
  fillCircle(img, s * 0.42, s * 0.38, s * 0.03, [40, 36, 32, 255]);
  fillCircle(img, s * 0.58, s * 0.38, s * 0.03, [40, 36, 32, 255]);
  fillCircle(img, s * 0.428, s * 0.372, s * 0.01, [255, 255, 255, 255]);
  fillCircle(img, s * 0.588, s * 0.372, s * 0.01, [255, 255, 255, 255]);
  fillTriangle(img, s * 0.5, s * 0.43, s * 0.47, s * 0.47, s * 0.53, s * 0.47, [230, 110, 120, 255]);
  strokeSmile(img, s * 0.5, s * 0.5, s * 0.05);
  whisker(img, s * 0.36, s * 0.46, -1);
  whisker(img, s * 0.64, s * 0.46, 1);
}

function drawBear(img: RgbaImage): void {
  const s = img.width;
  fillCircle(img, s * 0.32, s * 0.24, s * 0.09, [196, 132, 74, 255]);
  fillCircle(img, s * 0.68, s * 0.24, s * 0.09, [196, 132, 74, 255]);
  fillCircle(img, s * 0.32, s * 0.24, s * 0.05, [232, 186, 140, 255]);
  fillCircle(img, s * 0.68, s * 0.24, s * 0.05, [232, 186, 140, 255]);
  fillEllipse(img, s * 0.5, s * 0.4, s * 0.23, s * 0.21, [214, 150, 88, 255]);
  fillEllipse(img, s * 0.5, s * 0.66, s * 0.21, s * 0.2, [96, 148, 214, 255]);
  fillEllipse(img, s * 0.5, s * 0.46, s * 0.1, s * 0.08, [240, 214, 176, 255]);
  fillCircle(img, s * 0.42, s * 0.37, s * 0.026, [48, 34, 26, 255]);
  fillCircle(img, s * 0.58, s * 0.37, s * 0.026, [48, 34, 26, 255]);
  fillCircle(img, s * 0.5, s * 0.45, s * 0.022, [70, 42, 32, 255]);
  strokeSmile(img, s * 0.5, s * 0.5, s * 0.05);
}

function inkOutline(img: RgbaImage): void {
  const { width, height, data } = img;
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      if (copy[i + 3] > 20) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (copy[((y + dy) * width + (x + dx)) * 4 + 3] > 80) near = true;
        }
      }
      if (near) {
        data[i] = 62;
        data[i + 1] = 48;
        data[i + 2] = 40;
        data[i + 3] = 220;
      }
    }
  }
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
  for (let a = 0.2; a < Math.PI - 0.2; a += 0.05) {
    fillCircle(img, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 2.1, [62, 42, 36, 255]);
  }
}

function whisker(img: RgbaImage, x: number, y: number, dir: number): void {
  for (let i = 0; i < 10; i++) fillCircle(img, x + dir * i * 3.2, y + (i - 4) * 0.4, 1.1, [80, 60, 50, 200]);
}
