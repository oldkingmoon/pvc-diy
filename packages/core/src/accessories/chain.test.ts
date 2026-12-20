import assert from "node:assert/strict";
import test from "node:test";
import { CHAIN_LINK_INNER, CHAIN_LINK_RADIUS, CHAIN_LINK_STEP, CHAIN_LINK_TUBE } from "./meshes";

test("chain link spacing is smaller than the inner opening so links interlock", () => {
  assert.equal(CHAIN_LINK_INNER, 2 * (CHAIN_LINK_RADIUS - CHAIN_LINK_TUBE));
  assert.ok(CHAIN_LINK_STEP < CHAIN_LINK_INNER);
  assert.ok(Math.abs(CHAIN_LINK_STEP / CHAIN_LINK_INNER - 0.72) < 1e-6);
});
