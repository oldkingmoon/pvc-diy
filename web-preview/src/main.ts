import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  BOARD_COLORS,
  CHARM_GROUPS,
  CLASP_GROUPS,
  CharmEngine,
  DEFAULT_SELECTION,
  DEMO_ARTWORKS,
  LANYARD_GROUPS,
  buildBallChain,
  buildBraidLanyard,
  buildClasp,
  buildMiniCharm,
  buildVerticalChain,
  createDemoArtwork,
  createStudioEnvironment,
  getItem,
} from "@pvc-diy/core";
import { createWebCutoutService } from "./platform";

type Tab = "upload" | "clasp" | "lanyard" | "charm" | "board" | null;

const state = {
  tab: null as Tab,
  selection: { ...DEFAULT_SELECTION, charmIds: [] as string[] },
  uploaded: false,
  thumbs: new Map<string, string>(),
};

const app = document.querySelector("#app")!;
app.innerHTML = `
  <div class="studio">
    <header class="topbar">
      <h1>PVC 挂件 DIY</h1>
      <div class="top-actions">
        <button type="button" id="reset" aria-label="归位">归位</button>
        <button type="button" id="save" aria-label="存图">存图</button>
      </div>
    </header>
    <div class="stage-wrap">
      <canvas id="stage"></canvas>
      <div class="toast" id="toast"></div>
    </div>
    <nav class="dock" aria-label="工作室工具">
      <button type="button" data-tab="upload">换图</button>
      <button type="button" data-tab="clasp">扣件</button>
      <button type="button" data-tab="lanyard">挂绳</button>
      <button type="button" data-tab="charm">小挂件</button>
      <button type="button" data-tab="board">底板</button>
    </nav>
    <div class="tray" id="tray">
      <div class="tray-head">
        <strong id="tray-title">换图</strong>
        <button class="collapse" type="button">收起</button>
      </div>
      <div class="cards" id="cards"></div>
    </div>
    <input class="hidden-file" id="file" type="file" accept="image/*" />
  </div>
`;

const canvas = document.querySelector("#stage") as HTMLCanvasElement;
const engine = new CharmEngine({
  THREE,
  canvas,
  width: 390,
  height: 640,
  pixelRatio: window.devicePixelRatio || 2,
  OrbitControls,
});
engine.setArtwork(createDemoArtwork("dog"));
engine.setSelection(state.selection, false);
engine.start();

const cutout = createWebCutoutService();
const fileInput = document.querySelector("#file") as HTMLInputElement;
const stageWrap = document.querySelector(".stage-wrap") as HTMLElement;

function resizeStage(): void {
  const rect = stageWrap.getBoundingClientRect();
  engine.resize(Math.max(1, rect.width), Math.max(1, rect.height), window.devicePixelRatio || 2);
}
resizeStage();
const observer = new ResizeObserver(() => resizeStage());
observer.observe(stageWrap);

document.querySelector("#reset")!.addEventListener("click", () => engine.resetCamera());
document.querySelector("#save")!.addEventListener("click", () => {
  const url = engine.snapshot();
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = "pvc-charm.png";
  a.click();
});

document.querySelector(".dock")!.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("button");
  if (!btn?.dataset.tab) return;
  const tab = btn.dataset.tab as Tab;
  state.tab = state.tab === tab ? null : tab;
  renderTray();
  renderDock();
});

document.querySelector(".collapse")!.addEventListener("click", () => {
  state.tab = null;
  renderTray();
  renderDock();
});

document.querySelector("#cards")!.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("button");
  if (!btn || !state.tab) return;
  if (btn.dataset.demo === "upload") {
    fileInput.click();
    return;
  }
  if (btn.dataset.demo === "dog" || btn.dataset.demo === "cat" || btn.dataset.demo === "bear") {
    engine.setArtwork(createDemoArtwork(btn.dataset.demo));
    state.uploaded = true;
    return;
  }
  if (btn.dataset.board) {
    state.selection.boardColorId = btn.dataset.board;
    engine.setBoardColor(btn.dataset.board);
    renderTray();
    return;
  }
  if (!btn.dataset.id) return;
  applyItem(state.tab, btn.dataset.id);
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  fileInput.value = "";
  if (!file) return;
  if (cutout.processing) {
    showToast("正在抠图，请稍候");
    return;
  }
  showToast("正在压缩并抠图…");
  try {
    const result = await cutout.processFile(file, showToast);
    engine.setArtwork(result.image);
    state.uploaded = true;
    showToast(result.message ?? "抠图完成");
  } catch (err) {
    showToast((err as Error).message || "上传失败");
  }
});

function applyItem(tab: Exclude<Tab, null>, id: string): void {
  const item = getItem(id);
  if (tab === "clasp") state.selection.claspId = id;
  if (tab === "lanyard") state.selection.lanyardId = id;
  if (tab === "charm") {
    if (item.miniKind === "clear") state.selection.charmIds = [];
    else if (state.selection.charmIds.includes(id)) {
      state.selection.charmIds = state.selection.charmIds.filter((x) => x !== id);
    } else {
      state.selection.charmIds = [...state.selection.charmIds, id].slice(-2);
    }
  }
  engine.setSelection(state.selection, false);
  renderTray();
  renderDock();
}

function renderDock(): void {
  document.querySelectorAll(".dock button").forEach((btn) => {
    btn.classList.toggle("is-active", (btn as HTMLElement).dataset.tab === state.tab);
  });
}

function renderTray(): void {
  const tray = document.querySelector("#tray")!;
  tray.classList.toggle("is-open", Boolean(state.tab));
  if (!state.tab) return;
  const title = document.querySelector("#tray-title")!;
  const cards = document.querySelector("#cards")!;
  if (state.tab === "upload") {
    title.textContent = "换图";
    cards.scrollLeft = 0;
    cards.innerHTML = `
      <button class="card" data-demo="upload" type="button"><span class="thumb-fallback"></span><span>相册上传</span></button>
      ${DEMO_ARTWORKS.map((d) => `<button class="card" data-demo="${d.id}" type="button"><span class="thumb-fallback"></span><span>${d.label}</span></button>`).join("")}
    `;
    return;
  }
  if (state.tab === "board") {
    title.textContent = "底板";
    cards.scrollLeft = 0;
    cards.innerHTML = BOARD_COLORS.map((c) =>
      tile(c.id, c.code, c.name, state.thumbs.get(c.id) ?? "", state.selection.boardColorId === c.id, "board"),
    ).join("");
    return;
  }
  const groups = state.tab === "clasp" ? CLASP_GROUPS : state.tab === "lanyard" ? LANYARD_GROUPS : CHARM_GROUPS;
  title.textContent = state.tab === "clasp" ? "扣件" : state.tab === "lanyard" ? "挂绳" : "小挂件";
  const items = groups.flatMap((g) => g.items);
  cards.scrollLeft = 0;
  cards.innerHTML = items
    .map((item) => {
      const selected =
        item.kind === "clasp"
          ? state.selection.claspId === item.id
          : item.kind === "lanyard"
            ? state.selection.lanyardId === item.id
            : item.miniKind === "clear"
              ? state.selection.charmIds.length === 0
              : state.selection.charmIds.includes(item.id);
      return tile(item.id, item.code, item.name, item.thumbUrl || state.thumbs.get(item.id) || "", selected, "id");
    })
    .join("");
}

function tile(id: string, _code: string, name: string, thumb: string, selected = false, kind: "id" | "board" | "" = "id"): string {
  const attr = kind === "board" ? `data-board="${id}"` : kind === "id" && !["upload", "dog", "cat", "bear"].includes(id) ? `data-id="${id}"` : `data-demo-id="${id}"`;
  const img = thumb ? `<img alt="" src="${thumb}" />` : `<span class="thumb-fallback"></span>`;
  return `<button class="card${selected ? " is-selected" : ""}" ${attr} type="button">${img}<span>${name}</span></button>`;
}

function showToast(message: string): void {
  const toast = document.querySelector("#toast")!;
  toast.textContent = message;
  toast.classList.add("is-on");
  window.clearTimeout((showToast as unknown as { t?: number }).t);
  (showToast as unknown as { t?: number }).t = window.setTimeout(() => toast.classList.remove("is-on"), 2200);
}

function renderThumbs(): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(120, 120, false);
  renderer.setClearColor(0xe8e2d6, 1);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe8e2d6);
  scene.environment = createStudioEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0.4, 0.3, 4.2);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfff8f0, 0xd8d2c8, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.8);
  key.position.set(-2.4, 3.2, 4.2);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(2.5, 1.2, 3);
  scene.add(key, fill);

  const snap = (id: string, obj: THREE.Object3D) => {
    scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    obj.position.sub(center);
    const dist = Math.max(size.x, size.y, size.z, 0.8) * 1.55;
    camera.position.set(dist * 0.18, dist * 0.12, dist);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    state.thumbs.set(id, renderer.domElement.toDataURL("image/png"));
    scene.remove(obj);
  };

  for (const item of [...CLASP_GROUPS, ...CHARM_GROUPS].flatMap((g) => g.items)) {
    if (item.kind === "clasp") snap(item.id, buildClasp(THREE, item).group);
    else if (item.miniKind !== "clear") snap(item.id, buildMiniCharm(THREE, item));
  }
  const from = new THREE.Vector3(0, 1.1, 0);
  const to = new THREE.Vector3(0, -1.1, 0);
  for (const item of LANYARD_GROUPS.flatMap((g) => g.items)) {
    if (item.lanyardStyle === "chain") snap(item.id, buildVerticalChain(THREE, from, to, item.metal));
    else if (item.lanyardStyle === "ball") snap(item.id, buildBallChain(THREE, from, to));
    else if (item.lanyardStyle === "braid") snap(item.id, buildBraidLanyard(THREE, item, from, 0.4, -1.4));
    else {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.08, 12, 28),
        new THREE.MeshPhysicalMaterial({ color: 0xe4ebf2, metalness: 1, roughness: 0.1 }),
      );
      snap(item.id, ring);
    }
  }
  for (const board of BOARD_COLORS) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 0.18, 32),
      new THREE.MeshPhysicalMaterial({
        color: board.color,
        transparent: true,
        opacity: Math.max(0.35, board.opacity),
        roughness: board.roughness,
        clearcoat: 1,
      }),
    );
    mesh.rotation.x = Math.PI / 2.4;
    snap(board.id, mesh);
  }
  renderer.dispose();
  renderTray();
}

renderDock();
renderTray();
requestAnimationFrame(() => renderThumbs());

(window as unknown as { __pvc: unknown }).__pvc = {
  engine,
  state,
  applyItem,
  createDemoArtwork,
};
