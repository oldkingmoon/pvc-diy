import type { ThreeNS } from "../compat/threeCompat";
import { makeCanvas, setTextureSRGB } from "../compat/threeCompat";
import type { RgbaImage, Vec2 } from "../types";
import {
  boundsOf,
  dilate,
  paintDisk,
  paintNeck,
  prepareSubject,
  topAnchor,
  traceMaskContour,
  traceOuterContour,
} from "./contour";

export type PvcCharmBuild = {
  group: import("three").Group;
  hangLocal: import("three").Vector3;
  width: number;
  height: number;
  contour: Vec2[];
  artwork: RgbaImage;
  dispose: () => void;
};

const TARGET_MAX_CM = 5.0;
const MARGIN_CM = 0.4;
const THICKNESS = 0.35;
const BEVEL = 0.045;

export type PvcContourPrep = {
  artwork: RgbaImage;
  artContour: Vec2[];
  pvcContour: Vec2[];
  subjectBounds: { minX: number; minY: number; maxX: number; maxY: number };
  pvcBounds: { minX: number; minY: number; maxX: number; maxY: number };
  marginPx: number;
  pad: number;
};

export function preparePvcContours(artwork: RgbaImage): PvcContourPrep {
  const subject = prepareSubject(artwork);
  const artMaxPx = Math.max(1, subject.width, subject.height);
  const marginPx = Math.max(12, Math.round(artMaxPx * (MARGIN_CM / (TARGET_MAX_CM - MARGIN_CM * 2))));
  const tabRadiusPx = Math.max(16, Math.round(marginPx * 1.45));
  const pad = Math.ceil(marginPx + tabRadiusPx * 2 + 24);
  const padded = padArtwork(subject.image, pad);
  const mask = new Uint8Array(padded.width * padded.height);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) mask[i] = padded.data[p + 3] >= 128 ? 1 : 0;
  const artContour = traceMaskContour(mask, padded.width, padded.height);
  const dilated = dilate(mask, padded.width, padded.height, marginPx);
  const artTop = topAnchor(artContour);
  const tabCx = artTop.x;
  const tabCy = Math.max(tabRadiusPx + 6, artTop.y - tabRadiusPx * 0.72);
  paintNeck(dilated, padded.width, padded.height, tabCx, tabCy, artTop.x, artTop.y + marginPx * 0.4, tabRadiusPx * 0.58);
  paintDisk(dilated, padded.width, padded.height, tabCx, tabCy, tabRadiusPx, 1);
  const outer = traceMaskContour(dilated, padded.width, padded.height);
  const pvcContour = outer.length > 8 ? outer : artContour;
  return {
    artwork: padded,
    artContour,
    pvcContour,
    subjectBounds: boundsOf(artContour),
    pvcBounds: boundsOf(pvcContour),
    marginPx,
    pad,
  };
}

export function buildPvcCharm(THREE: ThreeNS, artwork: RgbaImage): PvcCharmBuild {
  const prep = preparePvcContours(artwork);
  const padded = prep.artwork;
  const artContour = prep.artContour;
  const pvcContour = prep.pvcContour;
  const artMaxPx = Math.max(1, prep.subjectBounds.maxX - prep.subjectBounds.minX, prep.subjectBounds.maxY - prep.subjectBounds.minY);
  const marginPx = prep.marginPx;
  const tabRadiusPx = Math.max(16, Math.round(marginPx * 1.45));
  const holeRadiusPx = Math.max(6, Math.round(tabRadiusPx * 0.38));
  const artTop = topAnchor(artContour);
  const tabCx = artTop.x;
  const tabCy = Math.max(tabRadiusPx + 6, artTop.y - tabRadiusPx * 0.72);
  const b = prep.pvcBounds;
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const scale = TARGET_MAX_CM / Math.max(1, b.maxX - b.minX, b.maxY - b.minY);
  void artMaxPx;

  const shape = contourToShape(THREE, pvcContour, cx, cy, scale, true);
  const hole = new THREE.Path();
  const holeR = holeRadiusPx * scale;
  const holeX = (tabCx - cx) * scale;
  const holeY = -(tabCy - cy) * scale;
  hole.absarc(holeX, holeY, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL * 0.85,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 24,
    steps: 1,
  });
  extrude.translate(0, 0, -THICKNESS / 2);
  extrude.computeVertexNormals();

  const pvcMat = createPvcMaterial(THREE);
  const pvcMesh = new THREE.Mesh(extrude, pvcMat);
  pvcMesh.castShadow = false;
  pvcMesh.renderOrder = 2;
  const edgeCurve = new THREE.CatmullRomCurve3(
    pvcContour.map((p) => new THREE.Vector3((p.x - cx) * scale, -(p.y - cy) * scale, THICKNESS / 2 + BEVEL * 0.4)),
    true,
  );
  const edgeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(edgeCurve, Math.max(48, pvcContour.length), 0.035, 6, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
  );
  edgeMesh.name = "pvc-edge";
  edgeMesh.renderOrder = 4;

  const artTex = imageToTexture(THREE, padded);
  const artShape = contourToShape(THREE, artContour, cx, cy, scale, true);
  const artGeo = new THREE.ShapeGeometry(artShape, 24);
  assignArtworkUVs(THREE, artGeo, padded, cx, cy, scale);
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0,
    side: THREE.FrontSide,
  });
  const printMat = new THREE.MeshBasicMaterial({
    map: artTex,
    transparent: true,
    side: THREE.FrontSide,
    alphaTest: 0.08,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const frontZ = THICKNESS / 2 + BEVEL + 0.002;
  const backZ = -(THICKNESS / 2 + BEVEL + 0.002);
  const whiteMesh = new THREE.Mesh(artGeo.clone(), whiteMat);
  whiteMesh.position.set(0, 0, frontZ - 0.003);
  whiteMesh.renderOrder = 1;
  const printFront = new THREE.Mesh(artGeo, printMat);
  printFront.position.set(0, 0, frontZ);
  printFront.renderOrder = 2;
  const printBackMat = printMat.clone();
  printBackMat.side = THREE.FrontSide;
  const printBack = new THREE.Mesh(artGeo.clone(), printBackMat);
  printBack.position.set(0, 0, backZ);
  printBack.rotation.y = Math.PI;
  printBack.renderOrder = 3;
  const whiteBack = new THREE.Mesh(artGeo.clone(), whiteMat.clone());
  whiteBack.position.set(0, 0, backZ + 0.003);
  whiteBack.rotation.y = Math.PI;
  whiteBack.renderOrder = 2;
  pvcMesh.renderOrder = 1;
  whiteMesh.renderOrder = 2;
  printFront.renderOrder = 3;
  pvcMat.depthWrite = false;
  pvcMat.transmission = 0;
  pvcMat.transparent = true;
  pvcMat.opacity = 0.46;

  const group = new THREE.Group();
  group.add(pvcMesh, whiteMesh, whiteBack, printFront, printBack, edgeMesh);

  const hangLocal = new THREE.Vector3(holeX, holeY, 0);
  const disposables: { dispose: () => void }[] = [extrude, artGeo, pvcMat, whiteMat, printMat, artTex];

  return {
    group,
    hangLocal,
    width: (b.maxX - b.minX) * scale,
    height: (b.maxY - b.minY) * scale,
    contour: pvcContour,
    artwork: padded,
    dispose: () => {
      for (const d of disposables) d.dispose();
      printBack.geometry.dispose();
      whiteMesh.geometry.dispose();
      whiteBack.geometry.dispose();
      (printBack.material as import("three").Material).dispose();
      (whiteBack.material as import("three").Material).dispose();
    },
  };
}

export function createPvcMaterial(THREE: ThreeNS): import("three").MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xf7fbff,
    metalness: 0,
    roughness: 0.028,
    transmission: 0,
    thickness: 0.35,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    reflectivity: 0.7,
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  const extra = mat as import("three").MeshPhysicalMaterial & {
    attenuationColor?: import("three").Color;
    attenuationDistance?: number;
    specularIntensity?: number;
  };
  if (extra.attenuationColor) extra.attenuationColor.set(0xf4fbff);
  if (typeof extra.attenuationDistance === "number") extra.attenuationDistance = 1.8;
  if (typeof extra.specularIntensity === "number") extra.specularIntensity = 1;
  return mat;
}

function contourToShape(THREE: ThreeNS, contour: Vec2[], cx: number, cy: number, scale: number, flipY: boolean): import("three").Shape {
  const shape = new THREE.Shape();
  contour.forEach((p, i) => {
    const x = (p.x - cx) * scale;
    const y = (flipY ? -(p.y - cy) : p.y - cy) * scale;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

function assignArtworkUVs(
  THREE: ThreeNS,
  geo: import("three").BufferGeometry,
  image: RgbaImage,
  cx: number,
  cy: number,
  scale: number,
): void {
  const pos = geo.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / scale + cx;
    const y = -pos.getY(i) / scale + cy;
    uv[i * 2] = x / image.width;
    uv[i * 2 + 1] = y / image.height;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function imageToTexture(THREE: ThreeNS, image: RgbaImage): import("three").DataTexture {
  const tex = new THREE.DataTexture(image.data, image.width, image.height);
  tex.needsUpdate = true;
  tex.flipY = false;
  setTextureSRGB(THREE, tex);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

function padArtwork(image: RgbaImage, pad: number): RgbaImage {
  const width = image.width + pad * 2;
  const height = image.height + pad * 2;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const si = (y * image.width + x) * 4;
      const di = ((y + pad) * width + (x + pad)) * 4;
      data[di] = image.data[si];
      data[di + 1] = image.data[si + 1];
      data[di + 2] = image.data[si + 2];
      data[di + 3] = image.data[si + 3];
    }
  }
  return { width, height, data };
}

export function artworkToCanvas(image: RgbaImage): HTMLCanvasElement {
  const canvas = makeCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D context unavailable");
  const img = ctx.createImageData(image.width, image.height);
  img.data.set(image.data);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
