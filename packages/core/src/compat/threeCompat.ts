export type ThreeNS = typeof import("three");

export function isModernColorSpace(THREE: ThreeNS): boolean {
  return typeof (THREE as { SRGBColorSpace?: string }).SRGBColorSpace === "string";
}

export function setTextureSRGB(THREE: ThreeNS, texture: import("three").Texture): void {
  const modern = THREE as ThreeNS & { SRGBColorSpace?: string };
  if (modern.SRGBColorSpace) {
    (texture as import("three").Texture & { colorSpace: string }).colorSpace = modern.SRGBColorSpace;
  } else {
    const legacy = THREE as ThreeNS & { sRGBEncoding?: number };
    (texture as import("three").Texture & { encoding: number }).encoding = legacy.sRGBEncoding ?? 3001;
  }
  texture.needsUpdate = true;
}

export function configureRenderer(THREE: ThreeNS, renderer: import("three").WebGLRenderer): void {
  const modern = THREE as ThreeNS & { SRGBColorSpace?: string; ACESFilmicToneMapping?: number };
  const r = renderer as import("three").WebGLRenderer & {
    outputColorSpace?: string;
    outputEncoding?: number;
    physicallyCorrectLights?: boolean;
    useLegacyLights?: boolean;
  };
  if (modern.SRGBColorSpace && "outputColorSpace" in r) {
    r.outputColorSpace = modern.SRGBColorSpace;
  } else {
    const legacy = THREE as ThreeNS & { sRGBEncoding?: number };
    r.outputEncoding = legacy.sRGBEncoding ?? 3001;
  }
  if ("physicallyCorrectLights" in r) r.physicallyCorrectLights = true;
  if ("useLegacyLights" in r) r.useLegacyLights = false;
  renderer.toneMapping = modern.ACESFilmicToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

export function makeCanvas(width: number, height: number): HTMLCanvasElement {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  if (typeof OffscreenCanvas !== "undefined") {
    const off = new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement;
    off.width = width;
    off.height = height;
    return off;
  }
  throw new Error("No 2D canvas implementation available");
}
