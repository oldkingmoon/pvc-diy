import assert from "node:assert/strict";
import test from "node:test";
import { connectorLength, miniSlotX, transformArcPoint } from "./meshes";
import { getItem } from "../catalog";

test("carabiner gate endpoints stay on a vertical D-oval", () => {
  const start = transformArcPoint(1.05, 0, 0.72, 1.55, 0);
  const end = transformArcPoint(1.05, Math.PI * 1.52, 0.72, 1.55, 0);
  const gap = Math.hypot(start.x - end.x, start.y - end.y);
  assert.ok(gap > 1.0 && gap < 3.2, `unexpected gate span ${gap}`);
  assert.ok(start.x > 0.3, "gate should sit on the right of a vertical carabiner");
});

test("connector lengths and mini slots stay outside the charm silhouette", () => {
  assert.ok(connectorLength(getItem("lanyard-chain-silver-short")) > 1.5);
  assert.ok(connectorLength(getItem("lanyard-none")) < 1);
  const left = miniSlotX(0, 2.2, 0.42);
  const right = miniSlotX(1, 2.2, 0.42);
  assert.ok(left < -2.2, `left slot ${left} overlaps charm`);
  assert.ok(right > 2.2, `right slot ${right} overlaps charm`);
});
