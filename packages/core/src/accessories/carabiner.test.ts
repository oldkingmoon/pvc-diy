import assert from "node:assert/strict";
import test from "node:test";
import { transformArcPoint } from "./meshes";

test("carabiner gate endpoints follow scaled rotated torus arc", () => {
  const start = transformArcPoint(1.15, 0, 0.72, 1.55, Math.PI * 0.18);
  const end = transformArcPoint(1.15, Math.PI * 1.55, 0.72, 1.55, Math.PI * 0.18);
  const gap = Math.hypot(start.x - end.x, start.y - end.y);
  assert.ok(gap > 1.2 && gap < 3.2, `unexpected gate span ${gap}`);
  assert.ok(Math.hypot(start.x - end.x, start.y - end.y) > 0.5);
});
