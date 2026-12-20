export type Vec2 = { x: number; y: number };

export type RgbaImage = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

export type CatalogKind = "clasp" | "lanyard" | "charm";

export type CatalogItem = {
  id: string;
  kind: CatalogKind;
  group: string;
  groupLabel: string;
  code: string;
  name: string;
  price: number;
  swatch: string;
  metal?: "silver" | "gold" | "black" | "blue" | "coral" | "pink" | "green" | "mint" | "yellow";
  lanyardStyle?: "braid" | "chain" | "ball" | "none";
  chainLength?: "short" | "long";
  braidPalette?: [string, string];
  wrapColor?: string;
  tagColor?: string;
  miniKind?: "flower" | "sushi" | "bottle" | "coffee" | "racket" | "clear";
  sizeCm?: number;
  thumbUrl?: string;
};

export type CatalogGroup = {
  id: string;
  label: string;
  kind: CatalogKind;
  items: CatalogItem[];
};

export type DiySelection = {
  claspId: string;
  lanyardId: string;
  charmIds: string[];
  boardColorId: string;
};

export type PriceBreakdown = {
  base: number;
  clasp: number;
  lanyard: number;
  charms: number;
  quantity: number;
  unit: number;
  total: number;
  lines: { label: string; amount: number }[];
};

export type CutoutResult = {
  image: RgbaImage;
  source: "api" | "fallback" | "demo";
  message?: string;
};

export type FactoryPackage = {
  printPngDataUrl: string;
  contourPngDataUrl: string;
  contourSvg: string;
  whiteInkPngDataUrl: string;
  bom: Record<string, unknown>;
};

export type EngineSnapshot = {
  dataUrl: string;
  width: number;
  height: number;
};

export type PointerPhase = "down" | "move" | "up";

export type EnginePointer = {
  x: number;
  y: number;
  phase: PointerPhase;
};
