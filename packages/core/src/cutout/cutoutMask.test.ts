import assert from "node:assert/strict";
import test from "node:test";
import { compositeMask, dataUrlToBlob, maskHasAlphaVariation } from "./CutoutService";
import type { RgbaImage } from "../types";

function solid(width: number, height: number, rgba: [number, number, number, number]): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = rgba[0];
    data[i + 1] = rgba[1];
    data[i + 2] = rgba[2];
    data[i + 3] = rgba[3];
  }
  return { width, height, data };
}

test("opaque 1-bit grayscale mask removes background using luminance", () => {
  const image = solid(8, 8, [40, 90, 180, 255]);
  const mask = solid(8, 8, [0, 0, 0, 255]);
  for (let y = 2; y <= 5; y++) {
    for (let x = 2; x <= 5; x++) {
      const i = (y * 8 + x) * 4;
      mask.data[i] = 255;
      mask.data[i + 1] = 255;
      mask.data[i + 2] = 255;
      mask.data[i + 3] = 255;
    }
  }
  assert.equal(maskHasAlphaVariation(mask), false);
  const cut = compositeMask(image, mask);
  assert.equal(cut.data[3], 0);
  const fg = (3 * 8 + 3) * 4;
  assert.ok(cut.data[fg + 3] >= 250);
  assert.equal(cut.data[fg + 3], 255);
  assert.equal(cut.data[fg], 40);
});

test("dataUrlToBlob accepts raw base64 without a data URL prefix", () => {
  const blob = dataUrlToBlob("aGVsbG8=");
  assert.equal(blob.type, "image/png");
  assert.ok(blob.size > 0);
});
