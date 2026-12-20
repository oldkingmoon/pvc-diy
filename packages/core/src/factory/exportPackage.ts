import { getBoardColor } from "../boardColors";
import { computePrice, getItem } from "../catalog";
import { rgbaToPngDataUrl } from "../cutout/CutoutService";
import { boundsOf, traceOuterContour } from "../geometry/contour";
import type { PvcCharmBuild } from "../geometry/pvcCharm";
import type { DiySelection, FactoryPackage, RgbaImage } from "../types";
import { makeCanvas } from "../compat/threeCompat";

const DPI = 300;
const PRINT_INCH = 5 / 2.54;

export function buildFactoryPackage(artwork: RgbaImage, selection: DiySelection, charm?: PvcCharmBuild | null): FactoryPackage {
  const print = renderPrintPng(artwork);
  const contour = charm?.contour ?? traceOuterContour(artwork);
  const contourPng = renderContourPng(artwork, contour);
  const white = renderWhiteInk(artwork);
  const svg = contourToSvg(contour, artwork.width, artwork.height);
  const price = computePrice(selection, 1);
  const bom = {
    spec: "PVC charm factory package V1",
    dpi: DPI,
    units: "mm",
    sizeMm: 50,
    thicknessMm: 3.5,
    selection: {
      boardColor: getBoardColor(selection.boardColorId),
      clasp: describe(selection.claspId),
      lanyard: describe(selection.lanyardId),
      minis: selection.charmIds.map(describe),
    },
    price,
    files: ["print-300dpi.png", "contour-diecut.svg", "contour-diecut.png", "white-ink-mask.png", "bom.json"],
  };
  return {
    printPngDataUrl: print,
    contourPngDataUrl: contourPng,
    contourSvg: svg,
    whiteInkPngDataUrl: white,
    bom,
  };
}

function describe(id: string): { id: string; name: string; code: string; price: number } {
  const item = getItem(id);
  return { id: item.id, name: `${item.groupLabel} ${item.name}`, code: item.code, price: item.price };
}

function renderPrintPng(artwork: RgbaImage): string {
  const px = Math.round(PRINT_INCH * DPI);
  const canvas = makeCanvas(px, px);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, px, px);
  const src = makeCanvas(artwork.width, artwork.height);
  const sctx = src.getContext("2d")!;
  const img = sctx.createImageData(artwork.width, artwork.height);
  img.data.set(artwork.data);
  sctx.putImageData(img, 0, 0);
  const scale = Math.min((px * 0.82) / artwork.width, (px * 0.82) / artwork.height);
  const w = artwork.width * scale;
  const h = artwork.height * scale;
  ctx.drawImage(src, (px - w) / 2, (px - h) / 2, w, h);
  return canvas.toDataURL("image/png");
}

function renderWhiteInk(artwork: RgbaImage): string {
  const data = new Uint8ClampedArray(artwork.data.length);
  for (let i = 0; i < artwork.data.length; i += 4) {
    const a = artwork.data[i + 3];
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
    data[i + 3] = a;
  }
  return rgbaToPngDataUrl({ width: artwork.width, height: artwork.height, data });
}

function renderContourPng(artwork: RgbaImage, contour: { x: number; y: number }[]): string {
  const canvas = makeCanvas(artwork.width, artwork.height);
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, artwork.width, artwork.height);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  contour.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  return canvas.toDataURL("image/png");
}

function contourToSvg(contour: { x: number; y: number }[], width: number, height: number): string {
  const b = boundsOf(contour);
  const d = contour.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <path d="${d}" fill="none" stroke="#111" stroke-width="1.5"/>
  <!-- bbox ${b.minX.toFixed(1)},${b.minY.toFixed(1)} ${b.maxX.toFixed(1)},${b.maxY.toFixed(1)} -->
</svg>`;
}
