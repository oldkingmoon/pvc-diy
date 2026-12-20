import * as THREE from "three";
import {
  BOARD_COLORS,
  CHARM_GROUPS,
  CharmEngine,
  DEFAULT_SELECTION,
  DEMO_ARTWORKS,
  buildFactoryPackage,
  computePrice,
  createDemoArtwork,
  formatYuan,
  getItem,
  groupsForTab,
  type CatalogGroup,
  type DiySelection,
  type FactoryPackage,
} from "@pvc-diy/core";
import { createWebCutoutService } from "./platform";

type Tab = "upload" | "clasp" | "lanyard" | "charm" | null;
type Screen = "diy" | "checkout" | "order";

const state = {
  screen: "diy" as Screen,
  tab: null as Tab,
  groupId: "",
  selection: { ...DEFAULT_SELECTION, charmIds: [] as string[] },
  uploadPane: "photo" as "photo" | "board",
  quantity: 1,
  uploaded: false,
  toast: "",
  snapshot: "",
  factory: null as FactoryPackage | null,
  address: "上海市徐汇区示例路 88 号",
  contact: "王小美 13800000000",
  orderStep: 0,
};

const app = document.querySelector("#app")!;
app.innerHTML = `
  <div class="phone">
    <section class="screen is-active" data-screen="diy">
      <div class="stage-wrap">
        <canvas id="stage"></canvas>
        <div class="rail">
          <button class="tab-upload" data-tab="upload" type="button">传图</button>
          <button class="tab-clasp" data-tab="clasp" type="button">扣件</button>
          <button class="tab-lanyard" data-tab="lanyard" type="button">挂绳</button>
          <button class="tab-charm" data-tab="charm" type="button">挂件<span class="badge" hidden>0</span></button>
        </div>
        <button class="pay" type="button">¥29.9 支付</button>
        <div class="toast" id="toast"></div>
      </div>
      <div class="tray" id="tray">
        <div class="tray-head">
          <div class="pills" id="pills"></div>
          <button class="collapse" type="button">收起</button>
        </div>
        <div class="cards" id="cards"></div>
      </div>
      <input class="hidden-file" id="file" type="file" accept="image/*" />
    </section>
    <section class="screen" data-screen="checkout">
      <div class="page">
        <button class="back" type="button" data-go="diy">返回 DIY</button>
        <h1>结算支付</h1>
        <img class="thumb" id="checkout-thumb" alt="挂件预览" />
        <div class="lines" id="checkout-lines"></div>
        <div class="qty">
          <span>数量</span>
          <div>
            <button type="button" id="qty-minus">-</button>
            <strong id="qty-val">1</strong>
            <button type="button" id="qty-plus">+</button>
          </div>
        </div>
        <label class="addr">收货人 / 电话<input id="contact" /></label>
        <label class="addr">收货地址<textarea id="address" rows="2"></textarea></label>
        <div class="line"><span>合计</span><strong id="checkout-total"></strong></div>
        <button class="primary" type="button" id="pay-now">立即微信支付</button>
      </div>
    </section>
    <section class="screen" data-screen="order">
      <div class="page">
        <button class="back" type="button" data-go="diy">再做一枚</button>
        <h1>订单进度</h1>
        <div class="timeline">
          <ol>
            <li data-step="0">已付款</li>
            <li data-step="1">工厂制作中</li>
            <li data-step="2">已发货</li>
          </ol>
        </div>
        <div class="lines" id="order-lines"></div>
        <div class="factory" id="factory"></div>
      </div>
    </section>
  </div>
`;

const canvas = document.querySelector("#stage") as HTMLCanvasElement;
const engine = new CharmEngine({
  THREE,
  canvas,
  width: 390,
  height: 720,
  pixelRatio: window.devicePixelRatio || 2,
});
engine.setArtwork(createDemoArtwork("dog"));
engine.setSelection(state.selection, false);
engine.start();

const cutout = createWebCutoutService();
const fileInput = document.querySelector("#file") as HTMLInputElement;

function resizeStage(): void {
  const wrap = canvas.parentElement!;
  const rect = wrap.getBoundingClientRect();
  engine.resize(Math.max(1, rect.width), Math.max(1, rect.height), window.devicePixelRatio || 2);
}
resizeStage();
window.addEventListener("resize", resizeStage);

function pointerPos(ev: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
}

canvas.addEventListener("pointerdown", (ev) => {
  canvas.setPointerCapture(ev.pointerId);
  const p = pointerPos(ev);
  engine.handlePointer({ ...p, phase: "down" });
});
canvas.addEventListener("pointermove", (ev) => {
  if (!canvas.hasPointerCapture(ev.pointerId)) return;
  const p = pointerPos(ev);
  engine.handlePointer({ ...p, phase: "move" });
});
canvas.addEventListener("pointerup", (ev) => {
  const p = pointerPos(ev);
  engine.handlePointer({ ...p, phase: "up" });
});
canvas.addEventListener("pointercancel", (ev) => {
  const p = pointerPos(ev);
  engine.handlePointer({ ...p, phase: "up" });
});

document.querySelector(".rail")!.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("button");
  if (!btn) return;
  const tab = btn.dataset.tab;
  if (tab === "upload" || tab === "clasp" || tab === "lanyard" || tab === "charm") {
    state.tab = state.tab === tab ? null : tab;
    if (state.tab === "upload") state.uploadPane = "photo";
    if (state.tab && state.tab !== "upload") {
      const groups = groupsForTab(state.tab);
      state.groupId = groups[0].id;
    }
    renderTray();
    renderRail();
  }
});

document.querySelector(".collapse")!.addEventListener("click", () => {
  state.tab = null;
  renderTray();
  renderRail();
});

document.querySelector("#pills")!.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("button");
  if (!btn) return;
  if (btn.dataset.pane === "photo" || btn.dataset.pane === "board") {
    state.uploadPane = btn.dataset.pane;
    renderTray();
    return;
  }
  if (!btn.dataset.group) return;
  state.groupId = btn.dataset.group;
  renderTray();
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
    renderRail();
    return;
  }
  if (btn.dataset.board) {
    state.selection.boardColorId = btn.dataset.board;
    engine.setBoardColor(btn.dataset.board);
    renderTray();
    return;
  }
  if (!btn.dataset.id || state.tab === "upload") return;
  applyItem(state.tab, btn.dataset.id);
});

document.querySelector(".pay")!.addEventListener("click", () => go("checkout"));
document.querySelector("#qty-minus")!.addEventListener("click", () => {
  state.quantity = Math.max(1, state.quantity - 1);
  renderCheckout();
});
document.querySelector("#qty-plus")!.addEventListener("click", () => {
  state.quantity += 1;
  renderCheckout();
});
document.querySelector("#pay-now")!.addEventListener("click", () => {
  state.contact = (document.querySelector("#contact") as HTMLInputElement).value;
  state.address = (document.querySelector("#address") as HTMLTextAreaElement).value;
  state.orderStep = 0;
  go("order");
  window.setTimeout(() => {
    state.orderStep = 1;
    renderOrder();
  }, 1200);
  window.setTimeout(() => {
    state.orderStep = 2;
    renderOrder();
  }, 2800);
});

document.querySelectorAll("[data-go]").forEach((el) => {
  el.addEventListener("click", () => go((el as HTMLElement).dataset.go as Screen));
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
    showToast(result.message ?? "抠图完成，已生成透明 PVC 挂件");
    renderRail();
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
      state.selection.charmIds = [...state.selection.charmIds, id];
    }
  }
  engine.setSelection(state.selection, true);
  renderTray();
  renderPrice();
  renderRail();
}

function renderRail(): void {
  const upload = document.querySelector(".tab-upload")!;
  upload.textContent = state.uploaded ? "换图" : "传图";
  document.querySelectorAll(".rail button").forEach((btn) => {
    btn.classList.toggle("is-active", (btn as HTMLElement).dataset.tab === state.tab);
  });
  const badge = document.querySelector(".badge") as HTMLElement;
  const count = state.selection.charmIds.length;
  badge.hidden = count === 0;
  badge.textContent = String(count);
}

function renderTray(): void {
  const tray = document.querySelector("#tray")!;
  tray.classList.toggle("is-open", Boolean(state.tab));
  if (!state.tab) return;
  const pills = document.querySelector("#pills")!;
  const cards = document.querySelector("#cards")!;
  if (state.tab === "upload") {
    pills.innerHTML = `
      <button class="pill${state.uploadPane === "photo" ? " is-active" : ""}" data-pane="photo" type="button">${state.uploaded ? "换图" : "传图"}</button>
      <button class="pill${state.uploadPane === "board" ? " is-active" : ""}" data-pane="board" type="button">板材颜色</button>
    `;
    if (state.uploadPane === "photo") {
      cards.innerHTML = `
        <button class="card" data-demo="upload" type="button"><span class="code">+</span><span class="swatch" style="background:#3ecf8e"></span><span>相册上传</span></button>
        <button class="card" data-demo="dog" type="button"><span class="code">01</span><span class="swatch" style="background:#e84040"></span><span>示例小狗</span></button>
        <button class="card" data-demo="cat" type="button"><span class="code">02</span><span class="swatch" style="background:#ffba5c"></span><span>示例小猫</span></button>
        <button class="card" data-demo="bear" type="button"><span class="code">03</span><span class="swatch" style="background:#d69658"></span><span>示例小熊</span></button>
      `;
    } else {
      cards.innerHTML = BOARD_COLORS.map(
        (c) => `<button class="card${state.selection.boardColorId === c.id ? " is-selected" : ""}" data-board="${c.id}" type="button">
          <span class="code">${c.code}</span>
          <span class="swatch glass" style="background:${c.swatch}"></span>
          <span>${c.name}</span>
        </button>`,
      ).join("");
    }
    return;
  }
  const groups = groupsForTab(state.tab);
  pills.innerHTML = groups
    .map((g) => `<button class="pill${g.id === state.groupId ? " is-active" : ""}" data-group="${g.id}" type="button">${g.label}</button>`)
    .join("");
  const group = groups.find((g) => g.id === state.groupId) ?? groups[0];
  cards.innerHTML = group.items.map((item) => cardHtml(item, group, state.selection)).join("");
}

function cardHtml(item: ReturnType<typeof getItem>, _group: CatalogGroup, selection: DiySelection): string {
  const selected =
    item.kind === "clasp"
      ? selection.claspId === item.id
      : item.kind === "lanyard"
        ? selection.lanyardId === item.id
        : item.miniKind === "clear"
          ? selection.charmIds.length === 0
          : selection.charmIds.includes(item.id);
  return `<button class="card${selected ? " is-selected" : ""}" data-id="${item.id}" type="button">
    <span class="code">${item.code}</span>
    <span class="swatch" style="background:${item.swatch}"></span>
    <span>${item.name}</span>
  </button>`;
}

function renderPrice(): void {
  const price = computePrice(state.selection, 1);
  (document.querySelector(".pay") as HTMLButtonElement).textContent = `${formatYuan(price.unit)} 支付`;
}

function go(screen: Screen): void {
  state.screen = screen;
  document.querySelectorAll(".screen").forEach((el) => {
    el.classList.toggle("is-active", (el as HTMLElement).dataset.screen === screen);
  });
  if (screen === "checkout") {
    state.snapshot = engine.snapshot();
    renderCheckout();
  }
  if (screen === "order") renderOrder();
  if (screen === "diy") requestAnimationFrame(resizeStage);
}

function renderCheckout(): void {
  const price = computePrice(state.selection, state.quantity);
  (document.querySelector("#checkout-thumb") as HTMLImageElement).src = state.snapshot;
  (document.querySelector("#qty-val") as HTMLElement).textContent = String(state.quantity);
  (document.querySelector("#contact") as HTMLInputElement).value = state.contact;
  (document.querySelector("#address") as HTMLTextAreaElement).value = state.address;
  document.querySelector("#checkout-lines")!.innerHTML = price.lines
    .map((line) => `<div class="line"><span>${line.label}</span><span>${formatYuan(line.amount)}</span></div>`)
    .join("");
  (document.querySelector("#checkout-total") as HTMLElement).textContent = formatYuan(price.total);
}

function renderOrder(): void {
  const price = computePrice(state.selection, state.quantity);
  document.querySelectorAll(".timeline li").forEach((li) => {
    const step = Number((li as HTMLElement).dataset.step);
    (li as HTMLElement).style.opacity = step <= state.orderStep ? "1" : "0.4";
    (li as HTMLElement).style.fontWeight = step === state.orderStep ? "700" : "400";
  });
  document.querySelector("#order-lines")!.innerHTML =
    price.lines.map((line) => `<div class="line"><span>${line.label}</span><span>${formatYuan(line.amount)}</span></div>`).join("") +
    `<div class="line"><span>数量</span><span>${state.quantity}</span></div>` +
    `<div class="line"><span>收货</span><span>${state.contact} · ${state.address}</span></div>` +
    `<div class="line"><span>合计</span><span>${formatYuan(price.total)}</span></div>`;
  const artwork = engine.getArtwork();
  if (artwork) state.factory = buildFactoryPackage(artwork, state.selection, engine.getCharmBuild());
  const factory = state.factory;
  if (!factory) return;
  document.querySelector("#factory")!.innerHTML = `
    <h2>工厂生产包</h2>
    <p>300 dpi 印刷图</p>
    <img alt="印刷图" src="${factory.printPngDataUrl}" />
    <p>刀模轮廓</p>
    <img alt="刀模" src="${factory.contourPngDataUrl}" />
    <p>白墨遮罩</p>
    <img alt="白墨" src="${factory.whiteInkPngDataUrl}" />
    <p>配件 BOM</p>
    <pre>${escapeHtml(JSON.stringify(factory.bom, null, 2))}</pre>
  `;
}

function showToast(message: string): void {
  const toast = document.querySelector("#toast")!;
  toast.textContent = message;
  toast.classList.add("is-on");
  window.clearTimeout((showToast as unknown as { t?: number }).t);
  (showToast as unknown as { t?: number }).t = window.setTimeout(() => toast.classList.remove("is-on"), 2200);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

renderRail();
renderPrice();
renderTray();

(window as unknown as { __pvc: unknown }).__pvc = {
  engine,
  state,
  applyItem,
  go,
  createDemoArtwork,
  CHARM_GROUPS,
  DEMO_ARTWORKS,
};
