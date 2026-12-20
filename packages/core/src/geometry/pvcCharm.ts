import type { ThreeNS } from "../compat/threeCompat";
import { makeCanvas, setTextureSRGB } from "../compat/threeCompat";
import type { BoardColor } from "../boardColors";
import type { RgbaImage, Vec2 } from "../types";
import {
  boundsOf,
  dilate,
  paintDisk,
  paintNeck,
  prepareSubject,
  topAnchor,
  traceMaskContour,
} from "./contour";

export type PvcCharmBuild = {
  group: import("three").Group;
  hangLocal: import("three").Vector3;
  width: number;
  height: number;
  halfWidth: number;
  contour: Vec2[];
  artwork: RgbaImage;
  faceMat: import("three").MeshPhysicalMaterial;
  sideMat: import("three").MeshPhysicalMaterial;
  dispose: () => void;
};

const TARGET_MAX_CM = 5.0;
const MARGIN_CM = 0.38;
export const PVC_THICKNESS = 0.3;
const BEVEL = 0.018;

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
  const marginPx = Math.max(10, Math.round(artMaxPx * (MARGIN_CM / (TARGET_MAX_CM - MARGIN_CM * 2))));
  const tabRadiusPx = Math.max(7, Math.round(marginPx * 0.52));
  const pad = Math.ceil(marginPx + tabRadiusPx * 2 + 20);
  const padded = padArtwork(subject.image, pad);
  const mask = new Uint8Array(padded.width * padded.height);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) mask[i] = padded.data[p + 3] >= 128 ? 1 : 0;
  const artContour = traceMaskContour(mask, padded.width, padded.height);
  const dilated = dilate(mask, padded.width, padded.height, marginPx);
  const artTop = topAnchor(artContour);
  const tabCx = artTop.x;
  const tabCy = Math.max(tabRadiusPx + 4, artTop.y - tabRadiusPx * 0.62);
  paintNeck(dilated, padded.width, padded.height, tabCx, tabCy, artTop.x, artTop.y + marginPx * 0.28, tabRadiusPx * 0.46);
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
  const marginPx = prep.marginPx;
  const tabRadiusPx = Math.max(7, Math.round(marginPx * 0.52));
  const holeRadiusPx = Math.max(3, Math.round(tabRadiusPx * 0.38));
  const artTop = topAnchor(artContour);
  const tabCx = artTop.x;
  const tabCy = Math.max(tabRadiusPx + 4, artTop.y - tabRadiusPx * 0.62);
  const b = prep.pvcBounds;
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const scale = TARGET_MAX_CM / Math.max(1, b.maxX - b.minX, b.maxY - b.minY);

  const shape = contourToShape(THREE, pvcContour, cx, cy, scale, true);
  const hole = new THREE.Path();
  const holeR = holeRadiusPx * scale;
  const holeX = (tabCx - cx) * scale;
  const holeY = -(tabCy - cy) * scale;
  hole.absarc(holeX, holeY, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: PVC_THICKNESS,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: 0.014,
    bevelOffset: 0,
    bevelSegments: 3,
    curveSegments: 28,
    steps: 1,
  });
  extrude.translate(0, 0, -PVC_THICKNESS / 2);
  extrude.computeVertexNormals();

  const faceMat = createFaceMaterial(THREE);
  const sideMat = createSideMaterial(THREE);
  const pvcMesh = new THREE.Mesh(extrude, [faceMat, sideMat]);
  pvcMesh.castShadow = true;
  pvcMesh.receiveShadow = true;
  pvcMesh.renderOrder = 2;
  pvcMesh.name = "pvc-body";

  const edgeCurve = new THREE.CatmullRomCurve3(
    pvcContour.map((p) => new THREE.Vector3((p.x - cx) * scale, -(p.y - cy) * scale, PVC_THICKNESS / 2 + BEVEL * 0.2)),
    true,
  );
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false });
  const edgeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(edgeCurve, Math.max(64, pvcContour.length), 0.012, 6, true),
    rimMat,
  );
  edgeMesh.name = "pvc-edge";
  edgeMesh.renderOrder = 5;
  const backEdge = edgeMesh.clone();
  backEdge.position.z = -(PVC_THICKNESS + BEVEL * 0.4);
  const holeRimFront = new THREE.Mesh(new THREE.TorusGeometry(holeR, 0.012, 8, 28), rimMat);
  holeRimFront.position.set(holeX, holeY, PVC_THICKNESS / 2 + 0.01);
  const holeRimBack = holeRimFront.clone();
  holeRimBack.position.z = -(PVC_THICKNESS / 2 + 0.01);

  const artTex = imageToTexture(THREE, padded);
  const artShape = contourToShape(THREE, artContour, cx, cy, scale, true);
  const artGeo = new THREE.ShapeGeometry(artShape, 28);
  assignArtworkUVs(THREE, artGeo, padded, cx, cy, scale);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0,
    side: THREE.FrontSide,
  });
  const printMat = new THREE.MeshBasicMaterial({
    map: artTex,
    transparent: true,
    side: THREE.FrontSide,
    alphaTest: 0.08,
    depthWrite: true,
  });

  const whiteMesh = new THREE.Mesh(artGeo.clone(), whiteMat);
  whiteMesh.position.set(0, 0, 0);
  whiteMesh.renderOrder = 3;
  whiteMesh.name = "print-white";

  const printFront = new THREE.Mesh(artGeo, printMat);
  printFront.position.set(0, 0, 0.005);
  printFront.renderOrder = 4;
  printFront.name = "print-front";

  const printBackMat = printMat.clone();
  printBackMat.side = THREE.FrontSide;
  const printBack = new THREE.Mesh(artGeo.clone(), printBackMat);
  printBack.position.set(0, 0, -0.005);
  printBack.rotation.y = Math.PI;
  printBack.renderOrder = 4;
  printBack.name = "print-back";

  const whiteBack = new THREE.Mesh(artGeo.clone(), whiteMat.clone());
  whiteBack.position.set(0, 0, -0.001);
  whiteBack.rotation.y = Math.PI;
  whiteBack.renderOrder = 3;

  faceMat.depthWrite = false;
  faceMat.transmission = 0;

  const group = new THREE.Group();
  group.name = "pvc-charm";
  group.add(pvcMesh, whiteMesh, whiteBack, printFront, printBack, edgeMesh, backEdge, holeRimFront, holeRimBack);

  const hangLocal = new THREE.Vector3(holeX, holeY, 0);
  const width = (b.maxX - b.minX) * scale;
  const height = (b.maxY - b.minY) * scale;
  const disposables: { dispose: () => void }[] = [extrude, artGeo, faceMat, sideMat, whiteMat, printMat, artTex];

  return {
    group,
    hangLocal,
    width,
    height,
    halfWidth: width * 0.5,
    contour: pvcContour,
    artwork: padded,
    faceMat,
    sideMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
      printBack.geometry.dispose();
      whiteMesh.geometry.dispose();
      whiteBack.geometry.dispose();
      (printBack.material as import("three").Material).dispose();
      (whiteBack.material as import("three").Material).dispose();
      edgeMesh.geometry.dispose();
      holeRimFront.geometry.dispose();
      rimMat.dispose();
    },
  };
}

export function createFaceMaterial(THREE: ThreeNS): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transmission: 0,
    thickness: PVC_THICKNESS,
    ior: 1.49,
    clearcoat: 1,
    clearcoatRoughness: 0.01,
    reflectivity: 1,
    envMapIntensity: 1.8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createSideMaterial(THREE: ThreeNS): import("three").MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xf7fbff,
    metalness: 0.08,
    roughness: 0.04,
    transmission: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });
}

export function applyBoardFinish(
  face: import("three").MeshPhysicalMaterial,
  side: import("three").MeshPhysicalMaterial,
  board: BoardColor,
): void {
  face.color.setHex(board.color);
  face.opacity = board.opacity;
  face.roughness = board.roughness;
  face.transmission = 0;
  face.transparent = true;
  face.depthWrite = false;
  face.clearcoat = board.frost > 0.5 ? 0.35 : 1;
  face.needsUpdate = true;
  side.color.setHex(board.edge);
  side.opacity = board.id === "board-clear" ? 0.52 : Math.min(0.78, board.opacity + 0.28);
  side.roughness = Math.max(0.05, board.roughness * 0.7);
  side.needsUpdate = true;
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
