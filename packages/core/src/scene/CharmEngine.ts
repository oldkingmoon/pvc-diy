import type { ThreeNS } from "../compat/threeCompat";
import { configureRenderer } from "../compat/threeCompat";
import { getItem } from "../catalog";
import { buildPvcCharm, type PvcCharmBuild } from "../geometry/pvcCharm";
import { createStudioRig, type StudioRig } from "../lighting/studio";
import {
  buildClasp,
  buildJumpRing,
  buildLanyard,
  buildMiniCharm,
  rebuildLanyardGeometry,
} from "../accessories/meshes";
import { CharmPhysics, linkCountForLanyard } from "../physics/assembly";
import type { DiySelection, EnginePointer, RgbaImage } from "../types";

export type CharmEngineOptions = {
  THREE: ThreeNS;
  canvas: HTMLCanvasElement | OffscreenCanvas | { width: number; height: number; getContext: Function };
  width: number;
  height: number;
  pixelRatio?: number;
};

export class CharmEngine {
  readonly THREE: ThreeNS;
  readonly renderer: import("three").WebGLRenderer;
  readonly scene: import("three").Scene;
  readonly camera: import("three").PerspectiveCamera;
  readonly physics = new CharmPhysics();
  selection: DiySelection = {
    claspId: "clasp-keyring-silver",
    lanyardId: "lanyard-chain-short",
    charmIds: [],
  };

  private canvas: CharmEngineOptions["canvas"];
  private width: number;
  private height: number;
  private studio: StudioRig;
  private charm: PvcCharmBuild | null = null;
  private claspGroup: import("three").Group | null = null;
  private lanyardGroup: import("three").Group | null = null;
  private jumpRing: import("three").Mesh | null = null;
  private miniGroups: import("three").Group[] = [];
  private assembly!: import("three").Group;
  private raycaster: import("three").Raycaster;
  private pointerNdc: import("three").Vector2;
  private draggingCharm = false;
  private orbiting = false;
  private lastPointer = { x: 0, y: 0 };
  private orbit = { yaw: 0.18, pitch: 0.08, targetYaw: 0.18, targetPitch: 0.08 };
  private clockLast = 0;
  private raf = 0;
  private running = false;
  private artwork: RgbaImage | null = null;

  constructor(opts: CharmEngineOptions) {
    this.THREE = opts.THREE;
    this.canvas = opts.canvas;
    this.width = opts.width;
    this.height = opts.height;
    const THREE = this.THREE;
    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.canvas as HTMLCanvasElement,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(opts.pixelRatio ?? 2, 2));
    this.renderer.setSize(opts.width, opts.height, false);
    configureRenderer(THREE, this.renderer);
    this.renderer.setClearColor(0xf7f8fa, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, opts.width / Math.max(1, opts.height), 0.1, 40);
    this.camera.position.set(0.12, 0.72, 6.15);
    this.studio = createStudioRig(THREE, this.renderer, this.scene);
    this.assembly = new THREE.Group();
    this.scene.add(this.assembly);
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.rebuildAccessories();
  }

  setArtwork(image: RgbaImage): void {
    this.artwork = image;
    if (this.charm) {
      this.assembly.remove(this.charm.group);
      this.charm.dispose();
    }
    this.charm = buildPvcCharm(this.THREE, image);
    this.assembly.add(this.charm.group);
    this.physics.rest.charmHangY = -this.charm.height;
    this.physics.impulse(0.55);
  }

  setSelection(selection: DiySelection, impulse = true): void {
    this.selection = {
      claspId: selection.claspId,
      lanyardId: selection.lanyardId,
      charmIds: [...selection.charmIds],
    };
    this.rebuildAccessories();
    if (impulse) this.physics.impulse(0.9);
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
    const ndcX = (p.x / this.width) * 2 - 1;
    const ndcY = -(p.y / this.height) * 2 + 1;
    if (p.phase === "down") {
      this.lastPointer = { x: p.x, y: p.y };
      const hit = this.hitCharm(ndcX, ndcY);
      if (hit) {
        this.draggingCharm = true;
        this.orbiting = false;
        this.physics.beginDrag(this.physics.particles.length - 1);
        this.dragCharmTo(ndcX, ndcY);
      } else {
        this.orbiting = true;
        this.draggingCharm = false;
      }
      return;
    }
    if (p.phase === "move") {
      if (this.draggingCharm) this.dragCharmTo(ndcX, ndcY);
      else if (this.orbiting) {
        const dx = (p.x - this.lastPointer.x) / this.width;
        const dy = (p.y - this.lastPointer.y) / this.height;
        this.orbit.targetYaw += dx * 1.6;
        this.orbit.targetPitch = clamp(this.orbit.targetPitch + dy * 1.1, -0.45, 0.55);
        this.lastPointer = { x: p.x, y: p.y };
      }
      return;
    }
    this.draggingCharm = false;
    this.orbiting = false;
    this.physics.endDrag();
    this.orbit.targetYaw *= 0.35;
    this.orbit.targetPitch *= 0.35;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clockLast = now();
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
    const t = now();
    const dt = Math.min(0.033, (t - this.clockLast) / 1000 || 0.016);
    this.clockLast = t;
    this.physics.step(dt);
    this.syncTransforms();
    this.orbit.yaw += (this.orbit.targetYaw - this.orbit.yaw) * 0.08;
    this.orbit.pitch += (this.orbit.targetPitch - this.orbit.pitch) * 0.08;
    if (!this.orbiting) {
      this.orbit.targetYaw += (0.12 - this.orbit.targetYaw) * 0.02;
      this.orbit.targetPitch += (0.06 - this.orbit.targetPitch) * 0.02;
    }
    const radius = 6.85;
    this.camera.position.set(
      Math.sin(this.orbit.yaw) * radius,
      0.86 + this.orbit.pitch * 1.4,
      Math.cos(this.orbit.yaw) * radius,
    );
    this.camera.lookAt(0, 0.28, 0);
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

  dispose(): void {
    this.stop();
    this.charm?.dispose();
    this.studio.dispose();
    this.renderer.dispose();
  }

  private rebuildAccessories(): void {
    const THREE = this.THREE;
    if (this.claspGroup) this.assembly.remove(this.claspGroup);
    if (this.lanyardGroup) this.assembly.remove(this.lanyardGroup);
    if (this.jumpRing) this.assembly.remove(this.jumpRing);
    for (const g of this.miniGroups) this.assembly.remove(g);
    const clasp = getItem(this.selection.claspId);
    const lanyard = getItem(this.selection.lanyardId);
    const { links, rest } = linkCountForLanyard(lanyard.lanyardStyle, lanyard.chainLength);
    this.physics.rebuild(links, rest);
    this.physics.setMinis(this.selection.charmIds);
    this.claspGroup = buildClasp(THREE, clasp);
    this.lanyardGroup = buildLanyard(THREE, lanyard, this.linkPoints());
    this.jumpRing = buildJumpRing(THREE);
    this.miniGroups = this.selection.charmIds.map((id) => buildMiniCharm(THREE, getItem(id)));
    this.assembly.add(this.claspGroup, this.lanyardGroup, this.jumpRing, ...this.miniGroups);
  }

  private syncTransforms(): void {
    const pts = this.physics.particles;
    if (this.claspGroup) {
      const p = pts[1] ?? pts[0];
      this.claspGroup.position.set(p.x, p.y, p.z);
      this.claspGroup.rotation.z = this.physics.charmAngle * 0.25;
    }
    if (this.lanyardGroup) {
      const item = getItem(this.selection.lanyardId);
      rebuildLanyardGeometry(this.THREE, this.lanyardGroup, item, this.linkPoints());
    }
    const attach = this.physics.charmAttach();
    if (this.jumpRing) {
      this.jumpRing.position.set(attach.x, attach.y, attach.z);
      this.jumpRing.rotation.x = Math.PI / 2.4;
    }
    if (this.charm) {
      const hang = this.charm.hangLocal;
      this.charm.group.position.set(attach.x - hang.x, attach.y - hang.y, attach.z);
      this.charm.group.rotation.z = this.physics.charmAngle * 0.35;
      this.charm.group.rotation.y = this.physics.twist * 0.25;
    }
    this.physics.minis.forEach((mini, i) => {
      const g = this.miniGroups[i];
      if (!g) return;
      g.position.set(mini.x, mini.y, mini.z);
      g.scale.setScalar(1.7);
      g.rotation.z = (mini.x - attach.x) * 0.8;
    });
  }

  private linkPoints(): import("three").Vector3[] {
    return this.physics.particles.map((p) => new this.THREE.Vector3(p.x, p.y, p.z));
  }

  private hitCharm(ndcX: number, ndcY: number): boolean {
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const targets: import("three").Object3D[] = [];
    if (this.charm) targets.push(this.charm.group);
    if (this.claspGroup) targets.push(this.claspGroup);
    targets.push(...this.miniGroups);
    const hits = this.raycaster.intersectObjects(targets, true);
    return hits.length > 0;
  }

  private dragCharmTo(ndcX: number, ndcY: number): void {
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const plane = new this.THREE.Plane(new this.THREE.Vector3(0, 0, 1), 0);
    const hit = new this.THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, hit);
    if (!hit) return;
    const attach = this.physics.charmAttach();
    this.physics.dragTo(hit.x, hit.y + (this.charm?.hangLocal.y ?? 0.7), attach.z * 0.4 + hit.x * 0.02);
    this.physics.twistVel += (ndcX - this.pointerNdc.x) * 0.01;
  }
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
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
