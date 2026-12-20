import type { RgbaImage, Vec2 } from "../types";

const ALPHA_CUTOFF = 18;

export function traceOuterContour(image: RgbaImage): Vec2[] {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    mask[i] = data[p + 3] >= ALPHA_CUTOFF ? 1 : 0;
  }
  const start = findStart(mask, width, height);
  if (!start) {
    return [
      { x: width * 0.2, y: height * 0.2 },
      { x: width * 0.8, y: height * 0.2 },
      { x: width * 0.8, y: height * 0.8 },
      { x: width * 0.2, y: height * 0.8 },
    ];
  }
  const loop = mooreTrace(mask, width, height, start.x, start.y);
  const simplified = rdp(loop, 1.35);
  return chaikin(simplified, 2);
}

export function rasterizeMask(image: RgbaImage): { mask: Uint8Array; width: number; height: number } {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    mask[i] = data[p + 3] >= ALPHA_CUTOFF ? 1 : 0;
  }
  return { mask, width, height };
}

export function dilate(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const out = new Uint8Array(mask.length);
  const r = Math.max(1, Math.round(radius));
  const r2 = r * r;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      for (let dy = -r; dy <= r; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r2) continue;
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          out[yy * width + xx] = 1;
        }
      }
    }
  }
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
  return chaikin(rdp(mooreTrace(mask, width, height, start.x, start.y), 1.2), 2);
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
  const x = band.reduce((s, p) => s + p.x, 0) / band.length;
  return { x, y: best.y };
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
