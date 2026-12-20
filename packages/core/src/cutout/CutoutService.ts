import type { CutoutResult, RgbaImage } from "../types";
import { makeCanvas } from "../compat/threeCompat";

export type CutoutTransport = {
  upload: (blob: Blob, fields: { lite: "1"; mask_max: string }) => Promise<CutoutApiResponse>;
};

export type CutoutApiResponse = {
  width: number;
  height: number;
  mask_png: string;
  bbox: [number, number, number, number];
  segmentation?: string;
  lite: number;
};

export type CutoutProgress = (message: string) => void;

const MAX_EDGE = 1024;
const JPEG_QUALITY = 0.88;

export class CutoutService {
  private busy = false;
  private transport: CutoutTransport;
  private decodeImage: (blob: Blob) => Promise<RgbaImage>;
  private encodeJpeg: (image: RgbaImage, quality: number) => Promise<Blob>;

  constructor(opts: {
    transport: CutoutTransport;
    decodeImage: (blob: Blob) => Promise<RgbaImage>;
    encodeJpeg: (image: RgbaImage, quality: number) => Promise<Blob>;
  }) {
    this.transport = opts.transport;
    this.decodeImage = opts.decodeImage;
    this.encodeJpeg = opts.encodeJpeg;
  }

  get processing(): boolean {
    return this.busy;
  }

  async processFile(file: Blob, onProgress?: CutoutProgress): Promise<CutoutResult> {
    if (this.busy) {
      throw new Error("正在抠图，请稍候再试");
    }
    this.busy = true;
    try {
      onProgress?.("正在压缩图片…");
      const original = await this.decodeImage(file);
      const resized = resizeLongEdge(original, MAX_EDGE);
      if (Math.max(original.width, original.height) > MAX_EDGE) {
        onProgress?.("已缩小到安全尺寸…");
      }
      const jpeg = await this.encodeJpeg(resized, JPEG_QUALITY);
      onProgress?.("正在识别主体…");
      try {
        const api = await withTimeout(this.transport.upload(jpeg, { lite: "1", mask_max: "512" }), 25000);
        if (!api?.mask_png) throw Object.assign(new Error("抠图结果为空"), { status: 500 });
        onProgress?.("正在合成透明底…");
        const mask = await this.decodeImage(dataUrlToBlob(api.mask_png));
        const cut = compositeMask(resized, mask);
        return { image: cut, source: "api" };
      } catch (err) {
        const status = (err as { status?: number }).status;
        const message = friendlyError(status, err);
        onProgress?.(message);
        const fallback = localFallbackCutout(resized);
        return { image: fallback, source: "fallback", message };
      }
    } finally {
      this.busy = false;
    }
  }
}

export function resizeLongEdge(image: RgbaImage, maxEdge: number): RgbaImage {
  const long = Math.max(image.width, image.height);
  if (long <= maxEdge) return image;
  const scale = maxEdge / long;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  return resample(image, width, height);
}

export function compositeMask(image: RgbaImage, mask: RgbaImage): RgbaImage {
  const resizedMask = mask.width === image.width && mask.height === image.height ? mask : resample(mask, image.width, image.height);
  const useAlpha = maskHasAlphaVariation(resizedMask);
  const out = new Uint8ClampedArray(image.data.length);
  const w = image.width;
  const h = image.height;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const m = sampleMask(resizedMask, x, y, useAlpha);
      const feather = featherMask(resizedMask, x, y, m, useAlpha);
      out[i] = image.data[i];
      out[i + 1] = image.data[i + 1];
      out[i + 2] = image.data[i + 2];
      out[i + 3] = Math.round(feather * 255);
    }
  }
  return { width: w, height: h, data: out };
}

export function maskHasAlphaVariation(mask: RgbaImage): boolean {
  for (let i = 3; i < mask.data.length; i += 4) {
    if (mask.data[i] < 255) return true;
  }
  return false;
}

export function localFallbackCutout(image: RgbaImage): RgbaImage {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data.length);
  const corners = [
    sampleRgb(data, width, 2, 2),
    sampleRgb(data, width, width - 3, 2),
    sampleRgb(data, width, 2, height - 3),
    sampleRgb(data, width, width - 3, height - 3),
  ];
  const bg = average(corners);
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - bg[0];
    const dg = data[i + 1] - bg[1];
    const db = data[i + 2] - bg[2];
    const dist = Math.hypot(dr, dg, db);
    const alpha = dist < 28 ? 0 : dist < 52 ? Math.round(((dist - 28) / 24) * 255) : 255;
    out[i] = data[i];
    out[i + 1] = data[i + 1];
    out[i + 2] = data[i + 2];
    out[i + 3] = alpha;
  }
  return { width, height, data: out };
}

export function rgbaToPngDataUrl(image: RgbaImage): string {
  const canvas = makeCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(image.width, image.height);
  img.data.set(image.data);
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

function friendlyError(status: number | undefined, err: unknown): string {
  if (status === 422) return "没有识别到主体，已改用本地简易抠图";
  if (status === 429) return "抠图请求太频繁，已改用本地简易抠图";
  if (status === 503) return "抠图服务繁忙，已改用本地简易抠图";
  if ((err as Error).name === "TimeoutError") return "抠图超时，已改用本地简易抠图";
  return "网络或服务不可用，已改用本地简易抠图";
}

function resample(image: RgbaImage, width: number, height: number): RgbaImage {
  const canvas = makeCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d")!;
  const src = ctx.createImageData(image.width, image.height);
  src.data.set(image.data);
  ctx.putImageData(src, 0, 0);
  const dest = makeCanvas(width, height);
  const dctx = dest.getContext("2d")!;
  dctx.imageSmoothingEnabled = true;
  dctx.drawImage(canvas, 0, 0, width, height);
  const out = dctx.getImageData(0, 0, width, height);
  return { width, height, data: out.data };
}

export function sampleMask(mask: RgbaImage, x: number, y: number, useAlpha = maskHasAlphaVariation(mask)): number {
  const i = (y * mask.width + x) * 4;
  const lum = (mask.data[i] + mask.data[i + 1] + mask.data[i + 2]) / 3 / 255;
  if (!useAlpha) return lum;
  const a = mask.data[i + 3] / 255;
  return a * lum;
}

function featherMask(mask: RgbaImage, x: number, y: number, center: number, useAlpha: boolean): number {
  let sum = center * 2;
  let w = 2;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= mask.width || yy >= mask.height) continue;
      sum += sampleMask(mask, xx, yy, useAlpha);
      w += 1;
    }
  }
  return Math.max(0, Math.min(1, sum / w));
}

function sampleRgb(data: Uint8ClampedArray, width: number, x: number, y: number): [number, number, number] {
  const i = (y * width + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}

function average(colors: [number, number, number][]): [number, number, number] {
  const s = colors.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]);
  return [s[0] / colors.length, s[1] / colors.length, s[2] / colors.length];
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  const hasPrefix = dataUrl.startsWith("data:") && comma >= 0;
  const head = hasPrefix ? dataUrl.slice(0, comma) : "";
  const body = (hasPrefix ? dataUrl.slice(comma + 1) : dataUrl).replace(/\s/g, "");
  const mime = /data:(.*?);base64/.exec(head)?.[1] ?? "image/png";
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error("timeout");
      err.name = "TimeoutError";
      reject(err);
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
