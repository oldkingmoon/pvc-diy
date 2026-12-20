import assert from "node:assert/strict";
import test from "node:test";
import { claspAttachDrop } from "../accessories/meshes";
import { getItem } from "../catalog";
import { CharmPhysics } from "./assembly";

function settle(physics: CharmPhysics, steps = 180): void {
  for (let i = 0; i < steps; i++) physics.step(1 / 60);
}

test("carabiner hub sits on the bottom attach loop and the charm hangs straight", () => {
  const physics = new CharmPhysics();
  physics.configure({
    lanyardStyle: "chain",
    chainLength: "long",
    miniIds: [],
    miniSizes: [],
    charmHeight: 5,
    claspAttachDrop: claspAttachDrop(getItem("clasp-carabiner-pink")),
  });
  physics.impulse(1.2);
  settle(physics, 300);
  const drop = physics.clasp.y - physics.hub.y;
  assert.ok(Math.abs(physics.clasp.x) < 0.05, `clasp x ${physics.clasp.x}`);
  assert.ok(Math.abs(physics.hub.x) < 0.05, `hub x ${physics.hub.x}`);
  assert.ok(Math.abs(drop - physics.attachDrop) < 0.08, `attach drop ${drop}`);
  const attach = physics.charmAttach();
  assert.ok(Math.abs(attach.x - physics.hub.x) < 0.06, `charm attach x ${attach.x}`);
  assert.ok(attach.y < physics.hub.y, "charm hole should hang below the hub");
  assert.equal(physics.charmAngle, 0);
  assert.equal(physics.twist, 0);
});

test("gold chain stays attached at the hub and hangs beside the charm", () => {
  const physics = new CharmPhysics();
  physics.configure({
    lanyardStyle: "chain",
    chainLength: "long",
    miniIds: [],
    miniSizes: [],
    charmHeight: 5,
    claspAttachDrop: claspAttachDrop(getItem("clasp-carabiner-pink")),
  });
  settle(physics, 240);
  assert.ok(physics.lanyard);
  const first = physics.lanyard!.particles[0];
  const last = physics.lanyard!.particles[physics.lanyard!.particles.length - 1];
  const firstDist = Math.hypot(first.x - physics.hub.x, first.y - physics.hub.y, first.z - physics.hub.z);
  assert.ok(firstDist < 0.95, `top chain particle drifted from hub: ${firstDist}`);
  assert.ok(last.x > 1.4, `chain should hang beside the charm, last x=${last.x}`);
  const attach = physics.charmAttach();
  const charmMidY = attach.y - physics.charmHeight * 0.52;
  const throughCharm = physics.lanyard!.particles.some(
    (p) => Math.abs(p.x - attach.x) < 1.2 && p.y < attach.y - 0.7 && p.y > attach.y - physics.charmHeight + 0.3,
  );
  assert.equal(throughCharm, false);
});
