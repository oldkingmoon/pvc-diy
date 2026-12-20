import assert from "node:assert/strict";
import test from "node:test";
import {
  CARABINER_ATTACH_Y,
  CARABINER_SCALE_X,
  CARABINER_SCALE_Y,
  claspAttachDrop,
  transformArcPoint,
} from "./meshes";
import { getItem } from "../catalog";

test("carabiner gate endpoints follow scaled rotated torus arc", () => {
  const start = transformArcPoint(1.15, 0, CARABINER_SCALE_X, CARABINER_SCALE_Y, 0);
  const end = transformArcPoint(1.15, Math.PI * 1.55, CARABINER_SCALE_X, CARABINER_SCALE_Y, 0);
  const gap = Math.hypot(start.x - end.x, start.y - end.y);
  assert.ok(gap > 1.2 && gap < 3.2, `unexpected gate span ${gap}`);
  assert.ok(start.x > 0.4, "gate should sit on the right side of a vertical carabiner");
  assert.ok(Math.abs(start.x) > Math.abs(end.x) - 0.2);
});

test("carabiner hangs vertically with the bottom loop centered on x=0", () => {
  assert.equal(CARABINER_SCALE_Y > CARABINER_SCALE_X, true);
  assert.ok(CARABINER_ATTACH_Y < -1.8);
  assert.equal(claspAttachDrop(getItem("clasp-carabiner-pink")), -CARABINER_ATTACH_Y);
});
