import type { ThreeNS } from "../compat/threeCompat";
import { configureRenderer } from "../compat/threeCompat";
import { getBoardColor, type BoardColor } from "../boardColors";
import { DEFAULT_SELECTION, getItem } from "../catalog";
import { buildPvcCharm, createPvcMaterial, type PvcCharmBuild } from "../geometry/pvcCharm";
import { createStudioRig, type StudioRig } from "../lighting/studio";
import {
  buildChain,
  buildClasp,
  buildJumpRing,
  buildLanyard,
  buildMiniCharm,
  claspAttachDrop,
  rebuildGroup,
} from "../accessories/meshes";
import { CharmPhysics, type DragTarget } from "../physics/assembly";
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
  selection: DiySelection = { ...DEFAULT_SELECTION, charmIds: [] };

  private canvas: CharmEngineOptions["canvas"];
  private width: number;
  private height: number;
  private studio: StudioRig;
  private charm: PvcCharmBuild | null = null;
  private claspGroup: import("three").Group | null = null;
  private lanyardGroup: import("three").Group | null = null;
  private mainChain: import("three").Group | null = null;
  private jumpRing: import("three").Mesh | null = null;
  private miniGroups: import("three").Group[] = [];
  private miniChains: import("three").Group[] = [];
  private assembly!: import("three").Group;
  private caustic: import("three").Mesh;
  private raycaster: import("three").Raycaster;
  private pointerNdc: import("three").Vector2;
  private draggingCharm = false;
  private orbiting = false;
  private lastPointer = { x: 0, y: 0 };
  private orbit = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
  private clockLast = 0;
  private raf = 0;
  private running = false;
  private artwork: RgbaImage | null = null;
  private hitMap = new Map<import("three").Object3D, DragTarget>();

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
    this.renderer.setClearColor(0xf5f3ee, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, opts.width / Math.max(1, opts.height), 0.2, 120);
    this.camera.position.set(0, 3.6, 26);
    this.studio = createStudioRig(THREE, this.renderer, this.scene);
    this.assembly = new THREE.Group();
    this.scene.add(this.assembly);
    this.caustic = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xd9dde3, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    this.caustic.position.set(0.2, -6.4, -9.2);
    this.scene.add(this.caustic);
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
    this.applyBoardToCharm();
    this.assembly.add(this.charm.group);
    this.physics.charmHeight = this.charm.height;
    this.physics.impulse(0.45);
  }

  setSelection(selection: DiySelection, impulse = true): void {
    this.selection = {
      claspId: selection.claspId,
      lanyardId: selection.lanyardId,
      charmIds: [...selection.charmIds],
      boardColorId: selection.boardColorId || DEFAULT_SELECTION.boardColorId,
    };
    this.rebuildAccessories();
    this.applyBoardToCharm();
    if (impulse) this.physics.impulse(0.85);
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
    const ndcX = (p.x / this.width) * 2 - 1;
    const ndcY = -(p.y / this.height) * 2 + 1;
    if (p.phase === "down") {
      this.lastPointer = { x: p.x, y: p.y };
      const hit = this.hitTarget(ndcX, ndcY);
      if (hit) {
        this.draggingCharm = true;
        this.orbiting = false;
        this.physics.beginDrag(hit);
        this.dragTo(ndcX, ndcY);
      } else {
        this.orbiting = true;
        this.draggingCharm = false;
      }
      return;
    }
    if (p.phase === "move") {
      if (this.draggingCharm) this.dragTo(ndcX, ndcY);
      else if (this.orbiting) {
        const dx = (p.x - this.lastPointer.x) / this.width;
        const dy = (p.y - this.lastPointer.y) / this.height;
        this.orbit.targetYaw += dx * 1.5;
        this.orbit.targetPitch = clamp(this.orbit.targetPitch + dy * 1.0, -0.4, 0.5);
        this.lastPointer = { x: p.x, y: p.y };
      }
      return;
    }
    this.draggingCharm = false;
    this.orbiting = false;
    this.physics.endDrag();
    this.orbit.targetYaw *= 0.4;
    this.orbit.targetPitch *= 0.4;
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
      this.orbit.targetYaw += (0 - this.orbit.targetYaw) * 0.03;
      this.orbit.targetPitch += (0 - this.orbit.targetPitch) * 0.03;
    }
    const radius = 26;
    const midY = this.assemblyMidY();
    this.camera.position.set(
      Math.sin(this.orbit.yaw) * radius,
      midY + 0.12 + this.orbit.pitch * 8,
      Math.cos(this.orbit.yaw) * radius,
    );
    this.camera.lookAt(0, midY, 0);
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
    const clear = (obj: import("three").Object3D | null) => {
      if (obj) this.assembly.remove(obj);
    };
    clear(this.claspGroup);
    clear(this.lanyardGroup);
    clear(this.mainChain);
    clear(this.jumpRing);
    for (const g of this.miniGroups) this.assembly.remove(g);
    for (const g of this.miniChains) this.assembly.remove(g);
    this.hitMap.clear();

    const clasp = getItem(this.selection.claspId);
    const lanyard = getItem(this.selection.lanyardId);
    const minis = this.selection.charmIds.map(getItem);
    this.physics.configure({
      lanyardStyle: lanyard.lanyardStyle,
      chainLength: lanyard.chainLength,
      miniIds: this.selection.charmIds,
      miniSizes: minis.map((m) => m.sizeCm ?? 3),
      charmHeight: this.charm?.height ?? 5,
      claspAttachDrop: claspAttachDrop(clasp),
    });

    this.claspGroup = buildClasp(THREE, clasp);
    this.mainChain = new THREE.Group();
    this.jumpRing = buildJumpRing(THREE, 0.38);
    this.lanyardGroup = buildLanyard(THREE, lanyard, this.lanyardPoints());
    this.miniGroups = minis.map((item) => buildMiniCharm(THREE, item));
    this.miniChains = this.physics.minis.map((strand) => buildChain(THREE, this.pointsOf(this.physics.hub, strand.particles), "silver"));
    this.assembly.add(this.claspGroup, this.mainChain, this.jumpRing, this.lanyardGroup, ...this.miniChains, ...this.miniGroups);
    this.hitMap.set(this.claspGroup, { strandId: "hub", index: 0 });
    if (this.charm) this.hitMap.set(this.charm.group, { strandId: "main", index: this.physics.main.particles.length - 1 });
    this.miniGroups.forEach((g, i) => this.hitMap.set(g, { strandId: this.physics.minis[i].id, index: this.physics.minis[i].particles.length - 1 }));
    if (this.lanyardGroup && this.physics.lanyard) {
      this.hitMap.set(this.lanyardGroup, { strandId: "lanyard", index: Math.floor(this.physics.lanyard.particles.length / 2) });
    }
  }

  private syncTransforms(): void {
    if (this.claspGroup) {
      this.claspGroup.position.set(this.physics.clasp.x, this.physics.clasp.y, this.physics.clasp.z);
      this.claspGroup.rotation.set(0, 0, 0);
    }
    const attach = this.physics.charmAttach();
    if (this.jumpRing) {
      this.jumpRing.position.set(this.physics.hub.x, this.physics.hub.y - 0.18, this.physics.hub.z);
      this.jumpRing.rotation.set(Math.PI / 2.05, Math.PI / 2, 0);
    }
    if (this.charm) {
      const hang = this.charm.hangLocal;
      const resting =
        !this.physics.dragging &&
        Math.abs(this.physics.charmAngle) < 0.02 &&
        Math.abs(this.physics.twist) < 0.04;
      this.charm.group.position.set(attach.x - hang.x, attach.y - hang.y, attach.z);
      this.charm.group.rotation.x = 0;
      this.charm.group.rotation.z = resting ? 0 : this.physics.charmAngle * 0.22;
      this.charm.group.rotation.y = resting ? 0 : this.physics.twist * 0.12;
      this.caustic.position.x = attach.x * 0.35;
      this.caustic.position.y = attach.y - this.charm.height * 0.55;
    }
    if (this.lanyardGroup) {
      rebuildGroup(this.lanyardGroup, buildLanyard(this.THREE, getItem(this.selection.lanyardId), this.lanyardPoints()));
    }
    this.physics.minis.forEach((strand, i) => {
      const end = strand.particles[strand.particles.length - 1];
      const g = this.miniGroups[i];
      if (g) {
        g.position.set(end.x, end.y, end.z);
        g.rotation.z = (end.x - this.physics.hub.x) * 0.08;
      }
      const chain = this.miniChains[i];
      if (chain) rebuildGroup(chain, buildChain(this.THREE, this.pointsOf(this.physics.hub, strand.particles), "silver"));
    });
  }

  private applyBoardToCharm(): void {
    if (!this.charm) return;
    const board = getBoardColor(this.selection.boardColorId);
    const pvc = this.charm.group.children[0] as import("three").Mesh;
    const mat = pvc.material as import("three").MeshPhysicalMaterial;
    applyBoardMaterial(mat, board);
    const causticMat = this.caustic.material as import("three").MeshBasicMaterial;
    causticMat.color.setHex(board.shadow);
    const edge = this.charm.group.getObjectByName("pvc-edge") as import("three").Mesh | undefined;
    if (edge) (edge.material as import("three").MeshBasicMaterial).color.setHex(board.edge);
  }

  private pointsOf(hub: { x: number; y: number; z: number }, particles: { x: number; y: number; z: number }[]): import("three").Vector3[] {
    return [hub, ...particles].map((p) => new this.THREE.Vector3(p.x, p.y, p.z));
  }

  private lanyardPoints(): import("three").Vector3[] {
    if (!this.physics.lanyard) return [];
    const item = getItem(this.selection.lanyardId);
    if (item.lanyardStyle === "chain") {
      const attachY = this.claspGroup?.userData.attachY;
      const start =
        typeof attachY === "number"
          ? {
              x: this.physics.clasp.x,
              y: this.physics.clasp.y + attachY,
              z: this.physics.clasp.z,
            }
          : this.physics.hub;
      return [start, this.physics.hub, ...this.physics.lanyard.particles].map(
        (p) => new this.THREE.Vector3(p.x, p.y, p.z),
      );
    }
    return this.pointsOf(this.physics.hub, this.physics.lanyard.particles);
  }

  private assemblyMidY(): number {
    const claspTop = this.physics.clasp.y + 2.35;
    const attach = this.physics.charmAttach();
    const hangY = this.charm?.hangLocal.y ?? 2.1;
    const charmBottom = attach.y - hangY - (this.charm?.height ?? 5) * 0.5;
    let bottom = charmBottom;
    if (this.physics.lanyard) {
      const last = this.physics.lanyard.particles[this.physics.lanyard.particles.length - 1];
      bottom = Math.min(bottom, last.y - 0.45);
    }
    return (claspTop + bottom) / 2;
  }

  private hitTarget(ndcX: number, ndcY: number): DragTarget | null {
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const targets: import("three").Object3D[] = [];
    if (this.charm) targets.push(this.charm.group);
    if (this.claspGroup) targets.push(this.claspGroup);
    if (this.lanyardGroup) targets.push(this.lanyardGroup);
    targets.push(...this.miniGroups);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (!hits.length) return null;
    let obj: import("three").Object3D | null = hits[0].object;
    while (obj) {
      const mapped = this.hitMap.get(obj);
      if (mapped) return mapped;
      obj = obj.parent;
    }
    return { strandId: "main", index: this.physics.main.particles.length - 1 };
  }

  private dragTo(ndcX: number, ndcY: number): void {
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const plane = new this.THREE.Plane(new this.THREE.Vector3(0, 0, 1), 0);
    const hit = new this.THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, hit);
    if (!hit) return;
    this.physics.dragTo(hit.x, hit.y, hit.z * 0.25);
    this.physics.twistVel += ndcX * 0.02;
  }
}

export function applyBoardMaterial(mat: import("three").MeshPhysicalMaterial, board: BoardColor): void {
  mat.color.setHex(board.color);
  mat.transmission = 0;
  mat.transparent = true;
  mat.opacity = board.id === "board-clear" || board.id === "board-iridescent" ? 0.46 : 0.78;
  mat.thickness = 0.35;
  mat.ior = 1.5;
  mat.roughness = 0.03;
  mat.clearcoat = 1;
  mat.clearcoatRoughness = 0.04;
  const anyMat = mat as import("three").MeshPhysicalMaterial & {
    attenuationColor?: import("three").Color;
    attenuationTint?: import("three").Color;
    attenuationDistance?: number;
    iridescence?: number;
    iridescenceIOR?: number;
    iridescenceThicknessMinimum?: number;
    iridescenceThicknessMaximum?: number;
    sheen?: number;
    sheenColor?: import("three").Color;
  };
  if (anyMat.attenuationColor) anyMat.attenuationColor.setHex(board.attenuation);
  if (anyMat.attenuationTint) anyMat.attenuationTint.setHex(board.attenuation);
  if (typeof anyMat.attenuationDistance === "number") anyMat.attenuationDistance = board.attenuationDistance;
  if (typeof anyMat.iridescence === "number") {
    anyMat.iridescence = board.iridescence;
    anyMat.iridescenceIOR = 1.35;
    anyMat.iridescenceThicknessMinimum = 120;
    anyMat.iridescenceThicknessMaximum = 480;
  } else if (typeof anyMat.sheen === "number" && board.iridescence > 0) {
    anyMat.sheen = 1;
    anyMat.sheenColor?.setHex(0x9ad7ff);
  }
  mat.needsUpdate = true;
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

void createPvcMaterial;
