import type { ThreeNS } from "../compat/threeCompat";
import { setTextureSRGB } from "../compat/threeCompat";
import type { CatalogItem } from "../types";

export type ClaspBuild = {
  group: import("three").Group;
  topAnchor: import("three").Vector3;
  bottomAnchor: import("three").Vector3;
  sideLeftAnchor: import("three").Vector3;
  sideRightAnchor: import("three").Vector3;
  bottomRingPos: import("three").Vector3;
};

export const CHAIN_LINK_RADIUS = 0.16;
export const CHAIN_LINK_TUBE = 0.036;
export const CHAIN_LINK_INNER = 2 * (CHAIN_LINK_RADIUS - CHAIN_LINK_TUBE);
export const CHAIN_LINK_STEP = CHAIN_LINK_INNER * 0.72;
export const JUMP_RING_RADIUS = 0.28;

export function metalMaterial(THREE: ThreeNS, color: number, roughness = 0.1): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness,
    clearcoat: 0.4,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.9,
  });
}

export function coatedMetal(THREE: ThreeNS, color: number, matte = false): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: matte ? 0.28 : 0.55,
    roughness: matte ? 0.48 : 0.18,
    clearcoat: matte ? 0.2 : 0.92,
    clearcoatRoughness: matte ? 0.4 : 0.1,
    envMapIntensity: 1.45,
  });
}

export function platedColor(metal: CatalogItem["metal"]): number {
  if (metal === "gold") return 0xf0c14d;
  if (metal === "black") return 0x2c3036;
  if (metal === "blue") return 0x2f6bff;
  if (metal === "pink") return 0xff8fb8;
  if (metal === "mint") return 0x7ed9b8;
  if (metal === "yellow") return 0xf2c94c;
  if (metal === "green") return 0x3ddc84;
  if (metal === "coral") return 0xff6b5a;
  return 0xe8eef4;
}

export function connectorLength(item: CatalogItem): number {
  if (item.lanyardStyle === "chain") return item.chainLength === "long" ? 3.15 : 2.15;
  if (item.lanyardStyle === "ball") return 2.55;
  return JUMP_RING_RADIUS * 2.05;
}

export function miniSlotX(slot: 0 | 1, charmHalfWidth: number, miniRadius: number): number {
  const x = charmHalfWidth + miniRadius * 0.55 + 0.1;
  return slot === 0 ? -x : x;
}

export function buildClasp(THREE: ThreeNS, item: CatalogItem): ClaspBuild {
  const group = new THREE.Group();
  group.name = "clasp";
  let topY = 1.2;
  let bottomY = -1.2;

  if (item.group === "pushgate") {
    return buildPushGateClasp(THREE, item.metal === "gold");
  }

  if (item.group === "carabiner") {
    const color = platedColor(item.metal);
    const radius = 1.05;
    const tube = 0.13;
    const arc = Math.PI * 1.52;
    const scaleX = 0.72;
    const scaleY = 1.55;
    const body = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 16, 36, arc), coatedMetal(THREE, color, item.metal === "black"));
    body.scale.set(scaleX, scaleY, scaleX);
    const startPt = transformArcPoint(radius, 0, scaleX, scaleY, 0);
    const endPt = transformArcPoint(radius, arc, scaleX, scaleY, 0);
    const gateLen = Math.hypot(startPt.x - endPt.x, startPt.y - endPt.y);
    const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, gateLen, 12), metalMaterial(THREE, 0xe4eaf0, 0.1));
    gate.position.set((startPt.x + endPt.x) / 2, (startPt.y + endPt.y) / 2, 0);
    gate.rotation.z = Math.atan2(-(startPt.x - endPt.x), startPt.y - endPt.y);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12), metalMaterial(THREE, 0xdde3ea, 0.1));
    hinge.position.set(endPt.x, endPt.y, 0);
    hinge.rotation.x = Math.PI / 2;
    const notch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), metalMaterial(THREE, 0xd5dce4, 0.1));
    notch.position.set(startPt.x, startPt.y, 0);
    const ringY = -radius * scaleY - 0.28;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 12, 24), metalMaterial(THREE, 0xe4ebf2, 0.1));
    ring.position.set(0, ringY, 0);
    ring.rotation.x = Math.PI / 2.15;
    group.add(body, gate, hinge, notch, ring);
    topY = radius * scaleY + tube;
    bottomY = ringY;
  } else if (item.group === "lobster") {
    const color = platedColor(item.metal);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 1.55, 16), metalMaterial(THREE, color, 0.1));
    body.position.y = 0.55;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.064, 12, 24, Math.PI * 1.25), metalMaterial(THREE, color, 0.1));
    hook.position.set(0.08, 1.42, 0);
    hook.rotation.z = -0.35;
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.42, 0.064), metalMaterial(THREE, color, 0.12));
    trigger.position.set(0.28, 1.28, 0);
    trigger.rotation.z = -0.4;
    const swivel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 14), metalMaterial(THREE, color, 0.1));
    swivel.position.y = -0.28;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.044, 12, 24), metalMaterial(THREE, color, 0.1));
    ring.position.y = -0.68;
    ring.rotation.x = Math.PI / 2.1;
    group.add(body, hook, trigger, swivel, ring);
    topY = 1.72;
    bottomY = -0.68;
  } else {
    const color = platedColor(item.metal);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.072, 16, 42), metalMaterial(THREE, color, 0.1));
    const inner = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.072, 16, 42), metalMaterial(THREE, color, 0.1));
    inner.rotation.x = 0.18;
    inner.position.z = 0.04;
    group.add(outer, inner);
    topY = 1.24;
    bottomY = -1.24;
  }

  markShadows(group);
  const bottomRingPos = new THREE.Vector3(0, bottomY, 0);
  return {
    group,
    topAnchor: new THREE.Vector3(0, topY, 0),
    bottomAnchor: bottomRingPos.clone(),
    sideLeftAnchor: new THREE.Vector3(-0.4, bottomY, 0),
    sideRightAnchor: new THREE.Vector3(0.4, bottomY, 0),
    bottomRingPos,
  };
}

function jewelryMetal(THREE: ThreeNS, champagne: boolean): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: champagne ? 0xd4b66a : 0xeef2f6,
    metalness: champagne ? 0.94 : 0.95,
    roughness: champagne ? 0.16 : 0.12,
    envMapIntensity: 1.9,
  });
}

function buildPushGateClasp(THREE: ThreeNS, champagne: boolean): ClaspBuild {
  const group = new THREE.Group();
  group.name = "clasp";
  const mat = jewelryMetal(THREE, champagne);
  const tube = 0.052;
  const half = 0.3;
  const legTop = 2.15;
  const legBot = 0.92;

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube, legTop - legBot, 14), mat);
  leftLeg.position.set(-half, (legTop + legBot) / 2, 0);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube, 0.42, 14), mat);
  rightUpper.position.set(half, legTop - 0.21, 0);
  const rightLower = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube, 0.62, 14), mat);
  rightLower.position.set(half, legBot + 0.31, 0);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(half, tube, 14, 28, Math.PI), mat);
  arch.position.set(0, legTop, 0);
  const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 10), mat);
  gate.position.set(half - 0.02, (legTop + legBot) / 2 - 0.02, 0);
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.05, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3a3428, roughness: 0.6 }),
  );
  seam.position.set(half, legTop - 0.46, 0.02);

  const base = new THREE.Mesh(chamferedHousing(THREE, 0.78, 0.26, 0.22, 0.028), mat);
  base.position.set(0, 0.74, 0);
  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a261f, roughness: 0.45, metalness: 0.4 }),
  );
  pin.position.set(0.28, 0.68, 0.12);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), mat);
  post.position.set(0, 0.5, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), mat);
  collar.position.set(0, 0.38, 0);

  const split = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 12, 28), mat);
  split.position.set(0, 0.12, 0);
  split.rotation.x = Math.PI / 2.05;

  const loopA = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 12, 24), mat);
  loopA.scale.set(0.72, 1.35, 0.72);
  loopA.position.set(0, -0.28, 0);
  const loopB = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 12, 24), mat);
  loopB.scale.set(0.72, 1.35, 0.72);
  loopB.position.set(0, -0.72, 0);
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), mat);
  rivet.rotation.z = Math.PI / 2;
  rivet.position.set(0, -0.5, 0);

  const jump = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 12, 28), mat);
  jump.scale.set(0.72, 1.15, 0.72);
  jump.position.set(0, -1.12, 0);
  jump.rotation.x = 0.35;

  group.add(leftLeg, rightUpper, rightLower, arch, gate, seam, base, pin, post, collar, split, loopA, loopB, rivet, jump);
  markShadows(group);
  const bottomY = -1.34;
  const bottomRingPos = new THREE.Vector3(0, bottomY, 0);
  return {
    group,
    topAnchor: new THREE.Vector3(0, legTop + half + tube, 0),
    bottomAnchor: bottomRingPos.clone(),
    sideLeftAnchor: new THREE.Vector3(-0.4, bottomY, 0),
    sideRightAnchor: new THREE.Vector3(0.4, bottomY, 0),
    bottomRingPos,
  };
}

export function buildJumpRing(THREE: ThreeNS, radius = JUMP_RING_RADIUS): import("three").Mesh {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 12, 28), metalMaterial(THREE, 0xe4ebf2, 0.09));
  ring.castShadow = true;
  ring.rotation.y = Math.PI / 2;
  return ring;
}

export function buildVerticalChain(
  THREE: ThreeNS,
  from: import("three").Vector3,
  to: import("three").Vector3,
  metal: CatalogItem["metal"] = "silver",
): import("three").Group {
  const group = new THREE.Group();
  group.name = "chain";
  const mat = metalMaterial(THREE, platedColor(metal), 0.1);
  const top = from.y;
  const bot = to.y;
  const span = Math.max(CHAIN_LINK_STEP, top - bot);
  const count = Math.max(3, Math.round(span / CHAIN_LINK_STEP));
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const link = new THREE.Mesh(new THREE.TorusGeometry(CHAIN_LINK_RADIUS, CHAIN_LINK_TUBE, 10, 18), mat);
    link.position.set(0, top - t * span, 0);
    link.rotation.y = (i % 2) * (Math.PI / 2);
    link.castShadow = true;
    group.add(link);
  }
  return group;
}

export function buildBallChain(
  THREE: ThreeNS,
  from: import("three").Vector3,
  to: import("three").Vector3,
): import("three").Group {
  const group = new THREE.Group();
  group.name = "ball-chain";
  const mat = metalMaterial(THREE, 0xe8eef4, 0.08);
  const span = Math.max(0.4, from.y - to.y);
  const step = 0.22;
  const count = Math.max(4, Math.round(span / step));
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const y = from.y - t * span;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), mat);
    ball.position.set(0, y, 0);
    ball.castShadow = true;
    group.add(ball);
    if (i < count - 1) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, step * 0.42, 8), mat);
      barrel.position.set(0, y - step * 0.5, 0);
      barrel.castShadow = true;
      group.add(barrel);
    }
  }
  return group;
}

export function buildBraidLanyard(
  THREE: ThreeNS,
  item: CatalogItem,
  claspBottom: import("three").Vector3,
  charmHalfWidth: number,
  charmBottomY: number,
): import("three").Group {
  const group = new THREE.Group();
  group.name = "lanyard";
  const palette = item.braidPalette ?? ["#1F5BFF", "#F4F7FF"];
  const z = -0.08;
  const outer = -(charmHalfWidth + 1.55);
  const inner = -(charmHalfWidth + 0.42);
  const bottom = Math.min(charmBottomY - 0.35, claspBottom.y - 5.6);
  const pts = [
    new THREE.Vector3(claspBottom.x - 0.05, claspBottom.y, z),
    new THREE.Vector3(outer * 0.45, claspBottom.y - 0.7, z),
    new THREE.Vector3(outer, claspBottom.y - 2.1, z),
    new THREE.Vector3(outer - 0.05, bottom + 1.35, z),
    new THREE.Vector3(outer + 0.35, bottom + 0.25, z),
    new THREE.Vector3((outer + inner) * 0.5, bottom, z),
    new THREE.Vector3(inner - 0.15, bottom + 0.35, z),
    new THREE.Vector3(inner, bottom + 1.45, z),
    new THREE.Vector3(inner + 0.05, claspBottom.y - 2.2, z),
    new THREE.Vector3(-0.55, claspBottom.y - 0.55, z),
    new THREE.Vector3(claspBottom.x - 0.05, claspBottom.y, z),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.35);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 128, 0.15, 14, true), braidMaterial(THREE, palette));
  tube.castShadow = true;
  group.add(tube);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.28, 14), metalMaterial(THREE, 0xcfd6de, 0.18));
  collar.position.copy(claspBottom);
  collar.position.y -= 0.08;
  collar.castShadow = true;
  group.add(collar);

  group.add(buildWrappedTag(THREE, curve, item.tagColor ?? "#F4F1EA", 0.22));
  return group;
}

function buildWrappedTag(
  THREE: ThreeNS,
  curve: import("three").CatmullRomCurve3,
  tagColor: string,
  t: number,
): import("three").Group {
  const group = new THREE.Group();
  const point = curve.getPoint(t);
  const tangent = curve.getTangent(t).normalize();
  const fabric = new THREE.MeshStandardMaterial({
    color: parseInt(tagColor.replace("#", ""), 16),
    roughness: 0.78,
    metalness: 0,
  });
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0x6d7a62, roughness: 0.7 });
  const sleeve = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 20), fabric);
  sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
  sleeve.position.copy(point);
  sleeve.castShadow = true;

  const outward = new THREE.Vector3(-1, -0.15, 0.2).normalize();
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.7), fabric);
  flap.position.copy(point).addScaledVector(outward, 0.42);
  flap.castShadow = true;
  const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.58, 0.4), stitchMat);
  stitch.position.copy(flap.position);
  stitch.position.x -= 0.05;
  const fold = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.56), fabric);
  fold.position.copy(flap.position);
  fold.position.y += 0.34;
  group.add(sleeve, flap, stitch, fold);
  return group;
}

export function buildMiniCharm(THREE: ThreeNS, item: CatalogItem): import("three").Group {
  const group = new THREE.Group();
  group.name = item.id;
  if (item.miniKind === "flower") {
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xb9f0c8,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      clearcoat: 1,
      transmission: 0,
    });
    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), glass);
      const a = (i / 5) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
      petal.scale.set(1, 1.12, 0.38);
      group.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 }));
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), metalMaterial(THREE, 0xdde3ea, 0.1));
    bell.position.set(0.72, 0.42, 0.08);
    group.add(center, bell);
  } else if (item.miniKind === "sushi") {
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.55 }));
    rice.scale.set(1.25, 0.48, 0.78);
    rice.position.y = -0.12;
    const salmon = new THREE.Mesh(
      new THREE.SphereGeometry(0.74, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xff8a3d, roughness: 0.28, clearcoat: 0.7 }),
    );
    salmon.scale.set(1.28, 0.36, 0.8);
    salmon.position.y = 0.22;
    group.add(rice, salmon);
  } else if (item.miniKind === "bottle") {
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      transparent: true,
      opacity: 0.55,
      roughness: 0.06,
      clearcoat: 1,
      transmission: 0,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.05, 16), glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.38, 12), glass);
    neck.position.y = 0.68;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12), coatedMetal(THREE, 0xff7a6a));
    cap.position.y = 0.92;
    group.add(body, neck, cap);
  } else if (item.miniKind === "coffee") {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 0.72, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.28, clearcoat: 0.5 }),
    );
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.35 }));
    coffee.position.y = 0.3;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.3 }));
    handle.position.set(0.46, 0, 0);
    handle.rotation.z = Math.PI / 2;
    group.add(cup, coffee, handle);
  }
  markShadows(group);
  return group;
}

export function miniRadius(item: CatalogItem): number {
  if (item.miniKind === "bottle") return 0.42;
  if (item.miniKind === "coffee") return 0.55;
  if (item.miniKind === "sushi") return 0.7;
  return 0.55;
}

export function rebuildGroup(group: import("three").Group, next: import("three").Group): void {
  while (group.children.length) {
    const child = group.children.pop()!;
    group.remove(child);
    const mesh = child as import("three").Mesh;
    mesh.geometry?.dispose();
  }
  for (const child of [...next.children]) group.add(child);
}

export function transformArcPoint(
  radius: number,
  theta: number,
  scaleX: number,
  scaleY: number,
  rotZ: number,
): { x: number; y: number } {
  const lx = radius * Math.cos(theta) * scaleX;
  const ly = radius * Math.sin(theta) * scaleY;
  return {
    x: lx * Math.cos(rotZ) - ly * Math.sin(rotZ),
    y: lx * Math.sin(rotZ) + ly * Math.cos(rotZ),
  };
}

function chamferedHousing(
  THREE: ThreeNS,
  width: number,
  height: number,
  depth: number,
  chamfer: number,
): import("three").ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + chamfer, -hh);
  shape.lineTo(hw - chamfer, -hh);
  shape.lineTo(hw, -hh + chamfer);
  shape.lineTo(hw, hh - chamfer);
  shape.lineTo(hw - chamfer, hh);
  shape.lineTo(-hw + chamfer, hh);
  shape.lineTo(-hw, hh - chamfer);
  shape.lineTo(-hw, -hh + chamfer);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, depth - chamfer * 2),
    bevelEnabled: true,
    bevelThickness: chamfer,
    bevelSize: chamfer,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -(depth / 2 - chamfer));
  geo.computeVertexNormals();
  return geo;
}

function markShadows(root: import("three").Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as import("three").Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function braidMaterial(THREE: ThreeNS, palette: [string, string]): import("three").MeshStandardMaterial {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const c0 = hex(palette[0]);
  const c1 = hex(palette[1]);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const weave = ((x + y) % 16 < 8) !== ((x - y + 128) % 16 < 8);
      const c = weave ? c0 : c1;
      const shade = 0.84 + 0.16 * Math.sin((x + y) * 0.45);
      data[i] = c[0] * shade;
      data[i + 1] = c[1] * shade;
      data[i + 2] = c[2] * shade;
      data[i + 3] = 255;
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.needsUpdate = true;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 16);
  setTextureSRGB(THREE, map);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.02 });
}

function hex(value: string): [number, number, number] {
  const n = parseInt(value.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
