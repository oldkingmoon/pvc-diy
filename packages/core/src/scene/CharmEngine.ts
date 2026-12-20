import type { ThreeNS } from "../compat/threeCompat";
import { configureRenderer } from "../compat/threeCompat";
import { getBoardColor } from "../boardColors";
import { DEFAULT_SELECTION, getItem } from "../catalog";
import { applyBoardFinish, buildPvcCharm, type PvcCharmBuild } from "../geometry/pvcCharm";
import { createStudioRig, type StudioRig } from "../lighting/studio";
import {
  buildBallChain,
  buildBraidLanyard,
  buildClasp,
  buildJumpRing,
  buildMiniCharm,
  buildVerticalChain,
  connectorLength,
  miniRadius,
  miniSlotX,
  type ClaspBuild,
} from "../accessories/meshes";
import type { DiySelection, EnginePointer, RgbaImage } from "../types";

export type OrbitControlsLike = {
  enableDamping: boolean;
  dampingFactor: number;
  enablePan: boolean;
  enableZoom: boolean;
  minDistance: number;
  maxDistance: number;
  target: import("three").Vector3;
  update: () => void;
  dispose?: () => void;
};

export type OrbitControlsCtor = new (
  camera: import("three").Camera,
  domElement: HTMLElement,
) => OrbitControlsLike;

export type CharmEngineOptions = {
  THREE: ThreeNS;
  canvas: HTMLCanvasElement | OffscreenCanvas | { width: number; height: number; getContext: Function };
  width: number;
  height: number;
  pixelRatio?: number;
  OrbitControls?: OrbitControlsCtor;
};

export class CharmEngine {
  readonly THREE: ThreeNS;
  readonly renderer: import("three").WebGLRenderer;
  readonly scene: import("three").Scene;
  readonly camera: import("three").PerspectiveCamera;
  selection: DiySelection = { ...DEFAULT_SELECTION, charmIds: [] };

  private canvas: CharmEngineOptions["canvas"];
  private width: number;
  private height: number;
  private studio: StudioRig;
  private charm: PvcCharmBuild | null = null;
  private clasp: ClaspBuild | null = null;
  private assembly!: import("three").Group;
  private controls: OrbitControlsLike | null = null;
  private home = { position: { x: 0, y: 0.2, z: 14 }, target: { x: 0, y: 0, z: 0 } };
  private resetting = false;
  private raf = 0;
  private running = false;
  private artwork: RgbaImage | null = null;
  private fallbackOrbit = { yaw: 0, pitch: 0.04, dist: 14, dragging: false, lastX: 0, lastY: 0 };

  constructor(opts: CharmEngineOptions) {
    this.THREE = opts.THREE;
    this.canvas = opts.canvas;
    this.width = opts.width;
    this.height = opts.height;
    const THREE = this.THREE;
    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.canvas as HTMLCanvasElement,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(opts.pixelRatio ?? 2, 2));
    this.renderer.setSize(opts.width, opts.height, false);
    configureRenderer(THREE, this.renderer);
    this.renderer.setClearColor(0xeeede6, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, opts.width / Math.max(1, opts.height), 0.1, 80);
    this.camera.position.set(0, 0.2, 14);
    this.studio = createStudioRig(THREE, this.renderer, this.scene);
    this.assembly = new THREE.Group();
    this.assembly.name = "assembly";
    this.scene.add(this.assembly);

    const canvasEl = opts.canvas as HTMLCanvasElement;
    if (opts.OrbitControls && typeof canvasEl.addEventListener === "function") {
      this.controls = new opts.OrbitControls(this.camera, canvasEl);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.enablePan = false;
      this.controls.enableZoom = true;
      this.controls.minDistance = 7;
      this.controls.maxDistance = 28;
      this.controls.target.set(0, 0, 0);
      this.controls.update();
    }
    this.rebuildAssembly();
  }

  setArtwork(image: RgbaImage): void {
    this.artwork = image;
    if (this.charm) {
      this.assembly.remove(this.charm.group);
      this.charm.dispose();
    }
    this.charm = buildPvcCharm(this.THREE, image);
    this.applyBoardToCharm();
    this.rebuildAssembly();
  }

  setSelection(selection: DiySelection, _impulse = false): void {
    this.selection = {
      claspId: selection.claspId,
      lanyardId: selection.lanyardId,
      charmIds: selection.charmIds.slice(0, 2),
      boardColorId: selection.boardColorId || DEFAULT_SELECTION.boardColorId,
    };
    this.rebuildAssembly();
    this.applyBoardToCharm();
  }

  setBoardColor(boardColorId: string): void {
    this.selection.boardColorId = boardColorId;
    this.applyBoardToCharm();
  }

  resize(width: number, height: number, pixelRatio?: number): void {
    this.width = width;
    this.height = height;
    if (pixelRatio) this.renderer.setPixelRatio(Math.min(pixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  handlePointer(p: EnginePointer): void {
    if (this.controls) return;
    if (p.phase === "down") {
      this.fallbackOrbit.dragging = true;
      this.fallbackOrbit.lastX = p.x;
      this.fallbackOrbit.lastY = p.y;
      return;
    }
    if (p.phase === "move" && this.fallbackOrbit.dragging) {
      const dx = (p.x - this.fallbackOrbit.lastX) / this.width;
      const dy = (p.y - this.fallbackOrbit.lastY) / this.height;
      this.fallbackOrbit.yaw += dx * 2.4;
      this.fallbackOrbit.pitch = clamp(this.fallbackOrbit.pitch + dy * 1.6, -0.7, 0.85);
      this.fallbackOrbit.lastX = p.x;
      this.fallbackOrbit.lastY = p.y;
      this.applyFallbackCamera();
      return;
    }
    this.fallbackOrbit.dragging = false;
  }

  resetCamera(): void {
    this.resetting = true;
    this.fallbackOrbit.yaw = 0;
    this.fallbackOrbit.pitch = 0.04;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.tick();
      this.raf = raf(this.canvas, loop);
    };
    this.raf = raf(this.canvas, loop);
  }

  stop(): void {
    this.running = false;
    caf(this.canvas, this.raf);
  }

  tick(): void {
    if (this.resetting) this.stepReset();
    if (this.controls) this.controls.update();
    else this.applyFallbackCamera();
    this.renderer.render(this.scene, this.camera);
  }

  snapshot(): string {
    this.renderer.render(this.scene, this.camera);
    const canvas = (this.canvas || this.renderer.domElement) as HTMLCanvasElement;
    if (typeof canvas.toDataURL === "function") return canvas.toDataURL("image/png");
    return "";
  }

  getArtwork(): RgbaImage | null {
    return this.artwork;
  }

  getCharmBuild(): PvcCharmBuild | null {
    return this.charm;
  }

  getCameraYaw(): number {
    const dx = this.camera.position.x - (this.controls?.target.x ?? 0);
    const dz = this.camera.position.z - (this.controls?.target.z ?? 0);
    return Math.atan2(dx, dz);
  }

  dispose(): void {
    this.stop();
    this.controls?.dispose?.();
    this.charm?.dispose();
    this.studio.dispose();
    this.renderer.dispose();
  }

  private rebuildAssembly(): void {
    this.assembly.position.set(0, 0, 0);
    while (this.assembly.children.length) this.assembly.remove(this.assembly.children[0]);
    const THREE = this.THREE;
    const claspItem = getItem(this.selection.claspId);
    const lanyard = getItem(this.selection.lanyardId);
    const minis = this.selection.charmIds.slice(0, 2).map(getItem);

    const holeY = 0;
    if (this.charm) {
      this.charm.group.position.set(-this.charm.hangLocal.x, holeY - this.charm.hangLocal.y, 0);
      this.charm.group.rotation.set(0, 0, 0);
      this.assembly.add(this.charm.group);
    }

    const pushgate = claspItem.group === "pushgate";
    const gap = pushgate && lanyard.lanyardStyle === "none" ? 0.02 : connectorLength(lanyard);
    this.clasp = buildClasp(THREE, claspItem);
    const claspY = holeY + gap - this.clasp.bottomRingPos.y;
    this.clasp.group.position.set(0, claspY, 0);
    this.assembly.add(this.clasp.group);

    const claspBottom = new THREE.Vector3(0, holeY + gap, 0);
    const holePos = new THREE.Vector3(0, holeY, 0);

    if (lanyard.lanyardStyle === "chain") {
      this.assembly.add(buildVerticalChain(THREE, claspBottom, holePos, lanyard.metal));
    } else if (lanyard.lanyardStyle === "ball") {
      this.assembly.add(buildBallChain(THREE, claspBottom, holePos));
    } else if (!pushgate) {
      const ring = buildJumpRing(THREE, Math.max(0.22, gap * 0.48));
      ring.position.set(0, (claspBottom.y + holePos.y) / 2, 0);
      this.assembly.add(ring);
    }

    if (lanyard.lanyardStyle === "braid") {
      const half = this.charm?.halfWidth ?? 2.2;
      const bottom = this.charm ? this.charm.group.position.y - this.charm.height * 0.5 : -2.5;
      this.assembly.add(buildBraidLanyard(THREE, lanyard, claspBottom, half, bottom));
    }

    minis.forEach((item, i) => {
      const slot = (i === 0 ? 0 : 1) as 0 | 1;
      const radius = miniRadius(item);
      const half = this.charm?.halfWidth ?? 2.2;
      const braidOuter = lanyard.lanyardStyle === "braid" && slot === 0 ? half + 1.55 + radius + 0.28 : 0;
      const x = braidOuter ? -braidOuter : miniSlotX(slot, half, radius);
      const ringY = claspBottom.y - 3.7;
      const mini = buildMiniCharm(THREE, item);
      mini.position.set(x, ringY - 0.95, 0.04);
      const ring = buildJumpRing(THREE, 0.15);
      ring.position.set(x, ringY, 0.04);
      const chainTop = claspBottom.clone();
      const chainBot = new THREE.Vector3(x, ringY + 0.12, 0.04);
      const chain = buildMiniConnector(THREE, chainTop, chainBot);
      this.assembly.add(chain, ring, mini);
    });

    this.frameAssembly();
  }

  private frameAssembly(): void {
    const THREE = this.THREE;
    const box = new THREE.Box3().setFromObject(this.assembly);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    this.assembly.position.sub(center);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const fov = (this.camera.fov * Math.PI) / 180;
    const fitH = maxDim / (2 * Math.tan(fov / 2));
    const fitW = fitH / Math.max(0.4, this.camera.aspect);
    const dist = Math.max(fitH, fitW) * 1.18;
    this.home.target = { x: 0, y: 0, z: 0 };
    this.home.position = { x: 0, y: 0.15, z: dist };
    this.fallbackOrbit.dist = dist;
    if (this.controls) {
      this.controls.target.set(0, 0, 0);
      this.controls.minDistance = Math.max(5, dist * 0.55);
      this.controls.maxDistance = dist * 2.1;
    }
    if (!this.resetting) {
      const yaw = this.getCameraYaw();
      if (Math.abs(yaw) < 0.02) {
        this.camera.position.set(0, 0.15, dist);
        this.camera.lookAt(0, 0, 0);
      }
    }
    this.controls?.update();
  }

  private applyBoardToCharm(): void {
    if (!this.charm) return;
    applyBoardFinish(this.charm.faceMat, this.charm.sideMat, getBoardColor(this.selection.boardColorId));
  }

  private applyFallbackCamera(): void {
    const { yaw, pitch, dist } = this.fallbackOrbit;
    this.camera.position.set(Math.sin(yaw) * dist, 0.15 + pitch * 4, Math.cos(yaw) * dist);
    this.camera.lookAt(0, 0, 0);
  }

  private stepReset(): void {
    const target = this.home.position;
    this.camera.position.x += (target.x - this.camera.position.x) * 0.14;
    this.camera.position.y += (target.y - this.camera.position.y) * 0.14;
    this.camera.position.z += (target.z - this.camera.position.z) * 0.14;
    if (this.controls) this.controls.target.set(0, 0, 0);
    this.camera.lookAt(0, 0, 0);
    if (this.camera.position.distanceTo(new this.THREE.Vector3(target.x, target.y, target.z)) < 0.04) {
      this.camera.position.set(target.x, target.y, target.z);
      this.resetting = false;
      this.controls?.update();
    }
  }
}

function buildMiniConnector(
  THREE: ThreeNS,
  from: import("three").Vector3,
  to: import("three").Vector3,
): import("three").Group {
  const group = new THREE.Group();
  const count = Math.max(7, Math.round(from.distanceTo(to) / 0.16));
  const sag = 0.16;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const link = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.024, 8, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xe4ebf2, metalness: 1, roughness: 0.1, envMapIntensity: 1.8 }),
    );
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t - sag * 4 * t * (1 - t);
    const z = from.z + (to.z - from.z) * t;
    link.position.set(x, y, z);
    const dx = to.x - from.x;
    const dy = to.y - from.y - sag * 4 * (1 - 2 * t);
    link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, 0).normalize());
    link.rotateY((i % 2) * (Math.PI / 2));
    link.castShadow = true;
    group.add(link);
  }
  return group;
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function raf(canvas: CharmEngineOptions["canvas"], cb: () => void): number {
  const c = canvas as HTMLCanvasElement & { requestAnimationFrame?: (cb: () => void) => number };
  if (typeof c.requestAnimationFrame === "function") return c.requestAnimationFrame(cb);
  if (typeof requestAnimationFrame === "function") return requestAnimationFrame(cb);
  return setTimeout(cb, 16) as unknown as number;
}

function caf(canvas: CharmEngineOptions["canvas"], id: number): void {
  const c = canvas as HTMLCanvasElement & { cancelAnimationFrame?: (id: number) => void };
  if (typeof c.cancelAnimationFrame === "function") c.cancelAnimationFrame(id);
  else if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
  else clearTimeout(id);
}
