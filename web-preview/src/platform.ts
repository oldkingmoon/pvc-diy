import {
  CutoutService,
  type CutoutApiResponse,
  type RgbaImage,
} from "@pvc-diy/core";

export function createWebCutoutService(): CutoutService {
  return new CutoutService({
    transport: {
      async upload(blob, fields) {
        const form = new FormData();
        form.append("file", blob, "upload.jpg");
        form.append("lite", fields.lite);
        form.append("mask_max", fields.mask_max);
        const res = await fetch("/api/cutout", { method: "POST", body: form });
        if (!res.ok) {
          const err = new Error(`cutout ${res.status}`) as Error & { status: number };
          err.status = res.status;
          throw err;
        }
        return (await res.json()) as CutoutApiResponse;
      },
    },
    decodeImage: blobToRgba,
    encodeJpeg: rgbaToJpeg,
  });
}

const MAX_DIM = 1024;

export async function blobToRgba(blob: Blob): Promise<RgbaImage> {
  const bitmap = await createImageBitmap(blob);
  const long = Math.max(bitmap.width, bitmap.height);
  const scale = long > MAX_DIM ? MAX_DIM / long : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bitmap, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height);
  bitmap.close();
  return { width, height, data: data.data };
}

export async function rgbaToJpeg(image: RgbaImage, quality: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(image.width, image.height);
  img.data.set(image.data);
  ctx.putImageData(img, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("JPEG 压缩失败");
  return blob;
}

export async function fileToRgba(file: File): Promise<RgbaImage> {
  return blobToRgba(file);
}
