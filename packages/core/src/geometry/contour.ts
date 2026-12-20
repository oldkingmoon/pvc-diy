import type { RgbaImage, Vec2 } from "../types";

const ALPHA_CUTOFF = 128;

export type SubjectPrep = {
  image: RgbaImage;
  mask: Uint8Array;
  width: number;
  height: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

export function prepareSubject(image: RgbaImage): SubjectPrep {
  const raw = rasterizeMask(image, ALPHA_CUTOFF);
  const cleaned = keepLargestComponents(raw.mask, raw.width, raw.height);
  const bounds = maskBounds(cleaned, raw.width, raw.height);
  const subjectW = Math.max(1, bounds.maxX - bounds.minX + 1);
  const subjectH = Math.max(1, bounds.maxY - bounds.minY + 1);
  const pad = Math.max(4, Math.round(Math.max(subjectW, subjectH) * 0.06));
  const minX = Math.max(0, Math.floor(bounds.minX) - pad);
  const minY = Math.max(0, Math.floor(bounds.minY) - pad);
  const maxX = Math.min(raw.width - 1, Math.ceil(bounds.maxX) + pad);
  const maxY = Math.min(raw.height - 1, Math.ceil(bounds.maxY) + pad);
  const width = Math.max(1, maxX - minX + 1);
  const height = Math.max(1, maxY - minY + 1);
  const data = new Uint8ClampedArray(width * height * 4);
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = minX + x;
      const sy = minY + y;
      const si = (sy * raw.width + sx) * 4;
      const di = (y * width + x) * 4;
      const keep = cleaned[sy * raw.width + sx];
      data[di] = image.data[si];
      data[di + 1] = image.data[si + 1];
      data[di + 2] = image.data[si + 2];
      data[di + 3] = keep ? image.data[si + 3] : 0;
      mask[y * width + x] = keep;
    }
  }
  return {
    image: { width, height, data },
    mask,
    width,
    height,
    bounds: { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1 },
  };
}

export function traceOuterContour(image: RgbaImage): Vec2[] {
  const prep = prepareSubject(image);
  const start = findStart(prep.mask, prep.width, prep.height);
  if (!start) {
    return [
      { x: prep.width * 0.2, y: prep.height * 0.2 },
      { x: prep.width * 0.8, y: prep.height * 0.2 },
      { x: prep.width * 0.8, y: prep.height * 0.8 },
      { x: prep.width * 0.2, y: prep.height * 0.8 },
    ];
  }
  return smoothClosed(mooreTrace(prep.mask, prep.width, prep.height, start.x, start.y), 1.15);
}

export function rasterizeMask(image: RgbaImage, cutoff = ALPHA_CUTOFF): { mask: Uint8Array; width: number; height: number } {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    mask[i] = data[p + 3] >= cutoff ? 1 : 0;
  }
  return { mask, width, height };
}

export function keepLargestComponents(mask: Uint8Array, width: number, height: number): Uint8Array {
  const labels = new Int32Array(mask.length);
  const areas: number[] = [0];
  const boxes: { minX: number; minY: number; maxX: number; maxY: number }[] = [
    { minX: 0, minY: 0, maxX: 0, maxY: 0 },
  ];
  let next = 1;
  const qx = new Int32Array(mask.length);
  const qy = new Int32Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (!mask[idx] || labels[idx]) continue;
      let head = 0;
      let tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      labels[idx] = next;
      let area = 0;
      let minX = x;
      let minY = y;
      let maxX = x;
      let maxY = y;
      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        area++;
        minX = Math.min(minX, cx);
        minY = Math.min(minY, cy);
        maxX = Math.max(maxX, cx);
        maxY = Math.max(maxY, cy);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = ny * width + nx;
          if (!mask[ni] || labels[ni]) continue;
          labels[ni] = next;
          qx[tail] = nx;
          qy[tail] = ny;
          tail++;
        }
      }
      areas[next] = area;
      boxes[next] = { minX, minY, maxX, maxY };
      next++;
    }
  }
  let largest = 1;
  for (let i = 2; i < next; i++) if (areas[i] > areas[largest]) largest = i;
  const keep = new Uint8Array(next);
  if (next > 1) keep[largest] = 1;
  const main = boxes[largest] ?? boxes[0];
  const minArea = Math.max(8, areas[largest] * 0.12);
  for (let i = 1; i < next; i++) {
    if (i === largest) continue;
    if (areas[i] < minArea) continue;
    if (boxesNear(main, boxes[i], Math.max(width, height) * 0.08)) keep[i] = 1;
  }
  const out = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) out[i] = keep[labels[i]] ? 1 : 0;
  return out;
}

export function dilate(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const r = Math.max(1, radius);
  const dist = distanceTransform(mask, width, height);
  const out = new Uint8Array(mask.length);
  const r2 = r * r;
  for (let i = 0; i < mask.length; i++) out[i] = dist[i] <= r2 ? 1 : 0;
  return out;
}

export function paintDisk(mask: Uint8Array, width: number, height: number, cx: number, cy: number, radius: number, value: 0 | 1): void {
  const r = Math.ceil(radius);
  const r2 = radius * radius;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    if (y < 0 || y >= height) continue;
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || x >= width) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) mask[y * width + x] = value;
    }
  }
}

export function paintNeck(
  mask: Uint8Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / Math.max(1, steps);
    paintDisk(mask, width, height, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, 1);
  }
}

export function traceMaskContour(mask: Uint8Array, width: number, height: number): Vec2[] {
  const start = findStart(mask, width, height);
  if (!start) return [];
  return smoothClosed(mooreTrace(mask, width, height, start.x, start.y), 1.05);
}

export function boundsOf(points: Vec2[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

export function topAnchor(points: Vec2[]): Vec2 {
  let best = points[0];
  for (const p of points) {
    if (p.y < best.y) best = p;
  }
  const band = points.filter((p) => p.y <= best.y + 6);
  const x = band.reduce((s, p) => s + p.x, 0) / Math.max(1, band.length);
  return { x, y: best.y };
}

export function maskBounds(mask: Uint8Array, width: number, height: number): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < minX) return { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1 };
  return { minX, minY, maxX, maxY };
}

function boxesNear(
  a: { minX: number; minY: number; maxX: number; maxY: number },
  b: { minX: number; minY: number; maxX: number; maxY: number },
  gap: number,
): boolean {
  return !(a.maxX + gap < b.minX || b.maxX + gap < a.minX || a.maxY + gap < b.minY || b.maxY + gap < a.minY);
}

function distanceTransform(mask: Uint8Array, width: number, height: number): Float32Array {
  const inf = 1e12;
  const grid = new Float32Array(mask.length);
  for (let i = 0; i < mask.length; i++) grid[i] = mask[i] ? 0 : inf;
  const f = new Float32Array(Math.max(width, height));
  const d = new Float32Array(Math.max(width, height));
  const v = new Int32Array(Math.max(width, height));
  const z = new Float32Array(Math.max(width, height) + 1);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
    dt1d(f, d, v, z, height);
    for (let y = 0; y < height; y++) grid[y * width + x] = d[y];
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) f[x] = grid[y * width + x];
    dt1d(f, d, v, z, width);
    for (let x = 0; x < width; x++) grid[y * width + x] = d[x];
  }
  return grid;
}

function dt1d(f: Float32Array, d: Float32Array, v: Int32Array, z: Float32Array, n: number): void {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

function findStart(mask: Uint8Array, width: number, height: number): Vec2 | null {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x]) return { x, y };
    }
  }
  return null;
}

function mooreTrace(mask: Uint8Array, width: number, height: number, sx: number, sy: number): Vec2[] {
  const dirs = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;
  const points: Vec2[] = [];
  let x = sx;
  let y = sy;
  let dir = 0;
  const maxSteps = width * height * 2;
  for (let step = 0; step < maxSteps; step++) {
    points.push({ x: x + 0.5, y: y + 0.5 });
    let found = false;
    for (let i = 0; i < 8; i++) {
      const nd = (dir + 6 + i) % 8;
      const nx = x + dirs[nd][0];
      const ny = y + dirs[nd][1];
      if (inside(nx, ny)) {
        x = nx;
        y = ny;
        dir = nd;
        found = true;
        break;
      }
    }
    if (!found) break;
    if (x === sx && y === sy && points.length > 8) break;
  }
  return points;
}

function smoothClosed(points: Vec2[], epsilon: number): Vec2[] {
  return chaikin(rdpClosed(points, epsilon), 3);
}

function rdpClosed(points: Vec2[], epsilon: number): Vec2[] {
  if (points.length < 4) return points.slice();
  let far = 0;
  let farD = -1;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y);
    if (d > farD) {
      farD = d;
      far = i;
    }
  }
  const first = rdp(points.slice(0, far + 1), epsilon);
  const second = rdp(points.slice(far).concat(points[0]), epsilon);
  return first.slice(0, -1).concat(second.slice(0, -1));
}

function rdp(points: Vec2[], epsilon: number): Vec2[] {
  if (points.length < 3) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop()!;
    let maxDist = 0;
    let index = start;
    const a = points[start];
    const b = points[end];
    for (let i = start + 1; i < end; i++) {
      const d = perpDist(points[i], a, b);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }
    if (maxDist > epsilon) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function perpDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len;
}

function chaikin(points: Vec2[], iterations: number): Vec2[] {
  let current = points;
  for (let n = 0; n < iterations; n++) {
    if (current.length < 3) return current;
    const next: Vec2[] = [];
    for (let i = 0; i < current.length; i++) {
      const a = current[i];
      const b = current[(i + 1) % current.length];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    current = next;
  }
  return current;
}
