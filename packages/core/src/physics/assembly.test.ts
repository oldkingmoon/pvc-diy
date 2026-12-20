import assert from "node:assert/strict";
import test from "node:test";
import { CHAIN_LINK_INNER, CHAIN_LINK_STEP, connectorLength, miniSlotX } from "../accessories/meshes";
import { getItem } from "../catalog";

test("vertical chain connector is long enough to hang from clasp to charm hole", () => {
  const shortLen = connectorLength(getItem("lanyard-chain-silver-short"));
  const longLen = connectorLength(getItem("lanyard-chain-gold-thin"));
  assert.ok(shortLen >= CHAIN_LINK_STEP * 3);
  assert.ok(longLen > shortLen);
  assert.ok(CHAIN_LINK_STEP < CHAIN_LINK_INNER);
});

test("mini charm slots sit outside the main charm half-width", () => {
  const half = 2.4;
  assert.ok(Math.abs(miniSlotX(0, half, 0.5)) > half);
  assert.ok(Math.abs(miniSlotX(1, half, 0.5)) > half);
});
