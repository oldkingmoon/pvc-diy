import assert from "node:assert/strict";
import test from "node:test";
import { preparePvcContours } from "./pvcCharm";
import type { RgbaImage } from "../types";

function makeSubjectWithSpeck(): RgbaImage {
  const width = 180;
  const height = 220;
  const data = new Uint8ClampedArray(width * height * 4);
  const fill = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * width + x) * 4;
        data[i] = 210;
        data[i + 1] = 70;
        data[i + 2] = 70;
        data[i + 3] = 255;
      }
    }
  };
  fill(58, 70, 122, 168);
  fill(78, 42, 102, 78);
  fill(12, 8, 13, 9);
  return { width, height, data };
}

test("stray speck does not hijack contour and acrylic border is unclipped", () => {
  const prep = preparePvcContours(makeSubjectWithSpeck());
  const s = prep.subjectBounds;
  const p = prep.pvcBounds;
  assert.ok(p.minX < s.minX - prep.marginPx * 0.45, `left margin missing: ${p.minX} vs ${s.minX}`);
  assert.ok(p.maxX > s.maxX + prep.marginPx * 0.45, `right margin missing: ${p.maxX} vs ${s.maxX}`);
  assert.ok(p.minY < s.minY - prep.marginPx * 0.2, `top lug/margin missing: ${p.minY} vs ${s.minY}`);
  assert.ok(p.maxY > s.maxY + prep.marginPx * 0.45, `bottom margin missing: ${p.maxY} vs ${s.maxY}`);
  assert.ok(p.minX > 1, "left border clipped to canvas");
  assert.ok(p.minY > 1, "top border clipped to canvas");
  assert.ok(p.maxX < prep.artwork.width - 2, "right border clipped to canvas");
  assert.ok(p.maxY < prep.artwork.height - 2, "bottom border clipped to canvas");
  assert.ok(prep.pvcContour.length > 16);
});
