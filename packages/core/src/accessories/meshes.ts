import type { ThreeNS } from "../compat/threeCompat";
import { setTextureSRGB } from "../compat/threeCompat";
import type { CatalogItem } from "../types";

export function metalMaterial(THREE: ThreeNS, color: number, roughness = 0.14): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.85,
  });
}

export function coatedMetal(THREE: ThreeNS, color: number): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.42,
    roughness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });
}

export function platedColor(metal: CatalogItem["metal"]): number {
  if (metal === "gold") return 0xf0c14d;
  if (metal === "black") return 0x2c3036;
  if (metal === "blue") return 0x2f6bff;
  if (metal === "pink") return 0xff8fb8;
  if (metal === "green") return 0x3ddc84;
  if (metal === "coral") return 0xff6b5a;
  return 0xe8eef4;
}

export const CARABINER_RADIUS = 1.15;
export const CARABINER_TUBE = 0.2;
export const CARABINER_SCALE_X = 0.78;
export const CARABINER_SCALE_Y = 1.72;
export const CARABINER_BOTTOM_Y = -CARABINER_RADIUS * CARABINER_SCALE_Y - CARABINER_TUBE * 0.15;
export const CARABINER_ATTACH_Y = CARABINER_BOTTOM_Y - 0.22;

export function claspAttachDrop(item: CatalogItem): number {
  if (item.group === "carabiner") return -CARABINER_ATTACH_Y;
  if (item.group === "lobster") return 1.7;
  if (item.group === "keyring") return 1.5;
  return 1.35;
}

export function buildClasp(THREE: ThreeNS, item: CatalogItem): import("three").Group {
  const group = new THREE.Group();
  group.name = "clasp";
  if (item.group === "carabiner") {
    const color = platedColor(item.metal);
    const radius = CARABINER_RADIUS;
    const tube = CARABINER_TUBE;
    const arc = Math.PI * 1.55;
    const scaleX = CARABINER_SCALE_X;
    const scaleY = CARABINER_SCALE_Y;
    const rotZ = 0;
    const body = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 14, 32, arc), coatedMetal(THREE, color));
    body.scale.set(scaleX, scaleY, scaleX);
    body.rotation.z = rotZ;
    const startPt = transformArcPoint(radius, 0, scaleX, scaleY, rotZ);
    const endPt = transformArcPoint(radius, arc, scaleX, scaleY, rotZ);
    const gateLen = Math.hypot(startPt.x - endPt.x, startPt.y - endPt.y);
    const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, gateLen, 12), metalMaterial(THREE, 0xe4eaf0, 0.12));
    gate.position.set((startPt.x + endPt.x) / 2, (startPt.y + endPt.y) / 2, 0);
    gate.rotation.z = Math.atan2(-(startPt.x - endPt.x), startPt.y - endPt.y);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 12), metalMaterial(THREE, 0xdde3ea, 0.12));
    hinge.position.set(endPt.x, endPt.y, 0);
    hinge.rotation.x = Math.PI / 2;
    const notch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), metalMaterial(THREE, 0xd5dce4, 0.12));
    notch.position.set(startPt.x, startPt.y, 0);
    const jump = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 10, 22), metalMaterial(THREE, 0xe4ebf2, 0.12));
    jump.position.set(0, CARABINER_ATTACH_Y, 0);
    jump.rotation.x = Math.PI / 2.2;
    group.add(body, gate, hinge, notch, jump);
    group.userData.attachY = jump.position.y;
  } else if (item.group === "lobster") {
    const color = platedColor(item.metal);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.1, 14), metalMaterial(THREE, color, 0.12));
    body.position.y = 0.7;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 12, 24, Math.PI * 1.2), metalMaterial(THREE, color, 0.12));
    hook.position.set(0.15, 1.85, 0);
    hook.rotation.z = -0.4;
    const swivel = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), metalMaterial(THREE, color, 0.11));
    swivel.position.y = -0.35;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.11, 16, 40), metalMaterial(THREE, color, 0.13));
    ring.position.y = -1.7;
    group.add(body, hook, swivel, ring);
    group.userData.attachY = -1.7;
  } else {
    const color = platedColor(item.metal);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 16, 42), metalMaterial(THREE, color, item.metal === "black" ? 0.18 : 0.12));
    group.add(ring);
    group.userData.attachY = -1.5;
  }
  return group;
}

export function buildJumpRing(THREE: ThreeNS, radius = 0.42): import("three").Mesh {
  return new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 10, 24), metalMaterial(THREE, 0xe4ebf2, 0.12));
}

export const CHAIN_LINK_RADIUS = 0.22;
export const CHAIN_LINK_TUBE = 0.048;
export const CHAIN_LINK_INNER = 2 * (CHAIN_LINK_RADIUS - CHAIN_LINK_TUBE);
export const CHAIN_LINK_STEP = CHAIN_LINK_INNER * 0.72;

export function buildChain(THREE: ThreeNS, points: import("three").Vector3[], metal: CatalogItem["metal"] = "silver"): import("three").Group {
  const group = new THREE.Group();
  if (points.length < 2) return group;
  const mat = metalMaterial(THREE, platedColor(metal), 0.13);
  const samples = samplePolyline(points, CHAIN_LINK_STEP);
  for (let i = 0; i < samples.length; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(CHAIN_LINK_RADIUS, CHAIN_LINK_TUBE, 10, 18), mat);
    link.position.copy(samples[i].point);
    link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), samples[i].tangent);
    link.rotateY((i % 2) * (Math.PI / 2));
    group.add(link);
  }
  return group;
}

function samplePolyline(points: import("three").Vector3[], step: number): { point: import("three").Vector3; tangent: import("three").Vector3 }[] {
  const out: { point: import("three").Vector3; tangent: import("three").Vector3 }[] = [];
  let carry = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const delta = b.clone().sub(a);
    const len = delta.length() || 0.0001;
    const tangent = delta.clone().multiplyScalar(1 / len);
    let dist = carry;
    while (dist <= len + 1e-6) {
      out.push({ point: a.clone().addScaledVector(tangent, dist), tangent: tangent.clone() });
      dist += step;
    }
    carry = dist - len;
  }
  if (!out.length) {
    const tangent = points[1].clone().sub(points[0]).normalize();
    out.push({ point: points[0].clone(), tangent });
  }
  return out;
}

export function buildLanyard(THREE: ThreeNS, item: CatalogItem, points: import("three").Vector3[]): import("three").Group {
  const group = new THREE.Group();
  group.name = "lanyard";
  if (item.lanyardStyle === "none" || points.length < 2) return group;
  if (item.lanyardStyle === "chain") {
    return buildChain(THREE, points, item.metal);
  }
  const palette = item.braidPalette ?? ["#1F5BFF", "#F4F7FF"];
  const curve = new THREE.CatmullRomCurve3(points, true);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.28, 12, true), braidMaterial(THREE, palette));
  group.add(tube);
  const wrapColor = parseInt((item.wrapColor ?? "#F7F4EE").replace("#", ""), 16);
  const top = points[0];
  for (let i = 0; i < 7; i++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.07, 8, 16),
      new THREE.MeshStandardMaterial({ color: wrapColor, roughness: 0.55 }),
    );
    coil.position.set(top.x, top.y - 0.35 - i * 0.16, top.z);
    coil.rotation.x = Math.PI / 2;
    group.add(coil);
  }
  const tagColor = parseInt((item.tagColor ?? "#F4F1EA").replace("#", ""), 16);
  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.1, 0.06),
    new THREE.MeshStandardMaterial({ color: tagColor, roughness: 0.7 }),
  );
  const mid = points[Math.floor(points.length * 0.35)];
  tag.position.set(mid.x + 0.7, mid.y, mid.z + 0.2);
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.45, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x1f6b3a, roughness: 0.55 }),
  );
  badge.position.copy(tag.position);
  badge.position.z += 0.02;
  group.add(tag, badge);
  return group;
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

export function buildMiniCharm(THREE: ThreeNS, item: CatalogItem): import("three").Group {
  const group = new THREE.Group();
  group.name = item.id;
  const ring = buildJumpRing(THREE, 0.28);
  ring.position.y = (item.sizeCm ?? 3) * 0.52;
  group.add(ring);
  if (item.miniKind === "flower") {
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xb9f0c8,
      transmission: 0.85,
      thickness: 0.25,
      roughness: 0.08,
      ior: 1.45,
      transparent: true,
      clearcoat: 1,
    });
    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), glass);
      const a = (i / 5) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0);
      petal.scale.set(1, 1.15, 0.35);
      group.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 }));
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 14), metalMaterial(THREE, 0x7dce6a, 0.2));
    bell.position.set(1.15, 0.9, 0.1);
    group.add(center, bell);
  } else if (item.miniKind === "sushi") {
    const rice = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.55 }));
    rice.scale.set(1.35, 0.55, 0.8);
    rice.position.y = -0.25;
    const salmon = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xff8a3d, roughness: 0.28, clearcoat: 0.7 }),
    );
    salmon.scale.set(1.4, 0.42, 0.82);
    salmon.position.y = 0.28;
    group.add(rice, salmon);
  } else if (item.miniKind === "bottle") {
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      transmission: 0.92,
      thickness: 0.22,
      roughness: 0.06,
      ior: 1.45,
      transparent: true,
      clearcoat: 1,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.7, 16), glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.7, 12), glass);
    neck.position.y = 1.1;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 12), coatedMetal(THREE, 0xff7a6a));
    cap.position.y = 1.5;
    group.add(body, neck, cap);
  } else if (item.miniKind === "coffee") {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.55, 1.15, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.32, clearcoat: 0.45 }),
    );
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.4 }));
    coffee.position.y = 0.5;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 16, Math.PI), coatedMetal(THREE, 0xf4efe6));
    handle.position.set(0.78, 0, 0);
    handle.rotation.z = Math.PI / 2;
    group.add(cup, coffee, handle);
  } else {
    const head = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 10, 28), metalMaterial(THREE, 0xdde3ea, 0.14));
    head.scale.set(0.85, 1.15, 1);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.3, 10), metalMaterial(THREE, 0xd5dce4, 0.16));
    handle.position.y = -2.1;
    group.add(head, handle);
  }
  return group;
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
      const shade = 0.82 + 0.18 * Math.sin((x + y) * 0.4);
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
  map.repeat.set(3, 14);
  setTextureSRGB(THREE, map);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.04 });
}

function hex(value: string): [number, number, number] {
  const n = parseInt(value.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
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
