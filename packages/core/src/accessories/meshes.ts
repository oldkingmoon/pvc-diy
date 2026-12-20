import type { ThreeNS } from "../compat/threeCompat";
import { setTextureSRGB } from "../compat/threeCompat";
import type { CatalogItem } from "../types";

export type AccessoryMeshes = {
  clasp: import("three").Group;
  lanyard: import("three").Group;
  jumpRing: import("three").Mesh;
  minis: import("three").Group[];
  dispose: () => void;
};

export function metalMaterial(THREE: ThreeNS, color: number, roughness = 0.22): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.4,
  });
}

export function coatedMetal(THREE: ThreeNS, color: number): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.35,
    roughness: 0.28,
    clearcoat: 0.8,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.15,
  });
}

export function buildClasp(THREE: ThreeNS, item: CatalogItem): import("three").Group {
  const group = new THREE.Group();
  group.name = "clasp";
  if (item.group === "carabiner") {
    const color = item.metal === "yellow" ? 0xf0c23a : item.metal === "blue" ? 0x3b78f0 : 0xff6a58;
    const body = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 12, 28, Math.PI * 1.45), coatedMetal(THREE, color));
    body.rotation.z = Math.PI * 0.28;
    const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 10), metalMaterial(THREE, 0xd8dde4, 0.18));
    gate.position.set(0.1, 0.02, 0);
    gate.rotation.z = 0.35;
    const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), metalMaterial(THREE, 0xcfd5de));
    hinge.position.set(-0.08, 0.08, 0);
    group.add(body, gate, hinge);
  } else {
    const color = item.metal === "gold" ? 0xe0b34a : 0xd5dbe3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 14, 36), metalMaterial(THREE, color, 0.16));
    group.add(ring);
  }
  return group;
}

export function buildJumpRing(THREE: ThreeNS): import("three").Mesh {
  return new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 24), metalMaterial(THREE, 0xd7dde6, 0.18));
}

export function buildLanyard(THREE: ThreeNS, item: CatalogItem, points: import("three").Vector3[]): import("three").Group {
  const group = new THREE.Group();
  group.name = "lanyard";
  if (item.lanyardStyle === "none" || points.length < 2) return group;
  if (item.lanyardStyle === "chain") {
    const mat = metalMaterial(THREE, 0xd5dbe4, 0.17);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 8, 16), mat);
      link.position.copy(mid);
      link.lookAt(b);
      if (i % 2 === 0) link.rotateY(Math.PI / 2);
      group.add(link);
    }
    return group;
  }
  const palette = item.braidPalette ?? ["#2F6BFF", "#FF8A3D"];
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.028, 10, false), braidMaterial(THREE, palette));
  group.add(tube);
  return group;
}

export function rebuildLanyardGeometry(THREE: ThreeNS, group: import("three").Group, item: CatalogItem, points: import("three").Vector3[]): void {
  while (group.children.length) {
    const child = group.children.pop()!;
    group.remove(child);
    const mesh = child as import("three").Mesh;
    mesh.geometry?.dispose();
  }
  const next = buildLanyard(THREE, item, points);
  for (const child of [...next.children]) group.add(child);
}

export function buildMiniCharm(THREE: ThreeNS, item: CatalogItem): import("three").Group {
  const group = new THREE.Group();
  group.name = item.id;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 16), metalMaterial(THREE, 0xd0d6de, 0.2));
  ring.position.y = 0.12;
  group.add(ring);
  if (item.miniKind === "bottle") {
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      transmission: 0.92,
      thickness: 0.18,
      roughness: 0.08,
      ior: 1.45,
      transparent: true,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 16), glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 12), glass);
    neck.position.y = 0.09;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), coatedMetal(THREE, 0xff7a6a));
    cap.position.y = 0.12;
    group.add(body, neck, cap);
  } else if (item.miniKind === "coffee") {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.04, 0.1, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.35, clearcoat: 0.4 }),
    );
    const coffee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.4 }),
    );
    coffee.position.y = 0.04;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), coatedMetal(THREE, 0xf4efe6));
    handle.position.set(0.055, 0, 0);
    handle.rotation.z = Math.PI / 2;
    group.add(cup, coffee, handle);
  } else {
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.012),
      new THREE.MeshStandardMaterial({ color: 0xff8fb8, roughness: 0.72 }),
    );
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.03, 0.014),
      new THREE.MeshStandardMaterial({ color: 0x5ad0a0, roughness: 0.7 }),
    );
    stripe.position.y = 0.03;
    group.add(cloth, stripe);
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
  map.repeat.set(2, 10);
  setTextureSRGB(THREE, map);

  const nrm = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const nx = 128 + Math.round(40 * Math.sin(x * 0.5));
      const ny = 128 + Math.round(40 * Math.cos(y * 0.5));
      nrm[i] = nx;
      nrm[i + 1] = ny;
      nrm[i + 2] = 255;
      nrm[i + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(nrm, size, size);
  normalMap.needsUpdate = true;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 10);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    roughness: 0.62,
    metalness: 0.04,
  });
}

function hex(value: string): [number, number, number] {
  const n = parseInt(value.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
