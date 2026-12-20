import { DEFAULT_BOARD_COLOR_ID, getBoardColor } from "./boardColors";
import type { CatalogGroup, CatalogItem, DiySelection, PriceBreakdown } from "./types";

export const BASE_CHARM_PRICE = 29.9;

export const CLASP_GROUPS: CatalogGroup[] = [
  {
    id: "carabiner",
    label: "登山扣",
    kind: "clasp",
    items: [
      item("clasp-carabiner-blue", "clasp", "carabiner", "登山扣", "01", "钴蓝", 3, "#2F6BFF", { metal: "blue" }),
      item("clasp-carabiner-black", "clasp", "carabiner", "登山扣", "02", "酷黑", 3, "#2A2D33", { metal: "black" }),
      item("clasp-carabiner-pink", "clasp", "carabiner", "登山扣", "03", "樱花粉", 3, "#FF8FB8", { metal: "pink" }),
      item("clasp-carabiner-green", "clasp", "carabiner", "登山扣", "04", "荧光绿", 3, "#3DDC84", { metal: "green" }),
      item("clasp-carabiner-coral", "clasp", "carabiner", "登山扣", "05", "珊瑚红", 3, "#FF6B5A", { metal: "coral" }),
    ],
  },
  {
    id: "lobster",
    label: "龙虾扣",
    kind: "clasp",
    items: [
      item("clasp-lobster-gold", "clasp", "lobster", "龙虾扣", "01", "电镀金色", 4, "#E0B34A", { metal: "gold" }),
      item("clasp-lobster-silver", "clasp", "lobster", "龙虾扣", "02", "电镀银色", 4, "#D5DCE4", { metal: "silver" }),
    ],
  },
  {
    id: "keyring",
    label: "钥匙圈",
    kind: "clasp",
    items: [
      item("clasp-keyring-silver", "clasp", "keyring", "钥匙圈", "01", "银色圈", 2, "#D5DCE4", { metal: "silver" }),
      item("clasp-keyring-gold", "clasp", "keyring", "钥匙圈", "02", "金色圈", 2, "#E0B34A", { metal: "gold" }),
      item("clasp-keyring-black", "clasp", "keyring", "钥匙圈", "03", "黑色圈", 2, "#2C3036", { metal: "black" }),
    ],
  },
];

export const LANYARD_GROUPS: CatalogGroup[] = [
  {
    id: "braid",
    label: "编织绳",
    kind: "lanyard",
    items: [
      item("lanyard-braid-blue-white", "lanyard", "braid", "编织绳", "01", "蓝白缠绕结+布标", 6, "#2F6BFF", {
        lanyardStyle: "braid",
        braidPalette: ["#1F5BFF", "#F4F7FF"],
        wrapColor: "#F7F4EE",
        tagColor: "#F4F1EA",
      }),
      item("lanyard-braid-green-yellow", "lanyard", "braid", "编织绳", "02", "绿黄缠绕结+布标", 6, "#2FBF71", {
        lanyardStyle: "braid",
        braidPalette: ["#1FAF68", "#F2D24A"],
        wrapColor: "#F2D24A",
        tagColor: "#F7F4EE",
      }),
      item("lanyard-braid-black-gray", "lanyard", "braid", "编织绳", "03", "黑灰缠绕结+布标", 6, "#3A3D44", {
        lanyardStyle: "braid",
        braidPalette: ["#2A2D33", "#C5C8CE"],
        wrapColor: "#D8D4CC",
        tagColor: "#F4F1EA",
      }),
      item("lanyard-braid-pink-white", "lanyard", "braid", "编织绳", "04", "粉白缠绕结+布标", 6, "#FF8FB8", {
        lanyardStyle: "braid",
        braidPalette: ["#FF7EB3", "#FFF6FA"],
        wrapColor: "#FFF4F8",
        tagColor: "#F7F4EE",
      }),
    ],
  },
  {
    id: "chain",
    label: "金属链",
    kind: "lanyard",
    items: [
      item("lanyard-chain-silver-short", "lanyard", "chain", "金属链", "01", "银色短链", 4, "#D5DCE4", {
        lanyardStyle: "chain",
        chainLength: "short",
        metal: "silver",
      }),
      item("lanyard-chain-gold-thin", "lanyard", "chain", "金属链", "02", "金色细链", 5, "#E0B34A", {
        lanyardStyle: "chain",
        chainLength: "long",
        metal: "gold",
      }),
    ],
  },
  {
    id: "none",
    label: "无",
    kind: "lanyard",
    items: [item("lanyard-none", "lanyard", "none", "无", "00", "不配挂绳", 0, "#E8E4DC", { lanyardStyle: "none" })],
  },
];

export const CHARM_GROUPS: CatalogGroup[] = [
  {
    id: "mini",
    label: "迷你件",
    kind: "charm",
    items: [
      item("charm-clear", "charm", "mini", "迷你件", "00", "清空", 0, "#F4F1EA", { miniKind: "clear" }),
      item("charm-flower", "charm", "mini", "迷你件", "01", "透明镂空花+铃铛", 8, "#B9F0C8", { miniKind: "flower", sizeCm: 3.0 }),
      item("charm-sushi", "charm", "mini", "迷你件", "02", "三文鱼寿司", 9, "#FF8A3D", { miniKind: "sushi", sizeCm: 4.0 }),
      item("charm-bottle", "charm", "mini", "迷你件", "03", "透明小酒瓶", 8, "#B9E7FF", { miniKind: "bottle", sizeCm: 3.5 }),
      item("charm-coffee", "charm", "mini", "迷你件", "04", "迷你咖啡杯", 8, "#C9844A", { miniKind: "coffee", sizeCm: 3.0 }),
      item("charm-racket", "charm", "mini", "迷你件", "05", "迷你网球拍", 9, "#D5DCE4", { miniKind: "racket", sizeCm: 6.0 }),
    ],
  },
];

export const DEFAULT_SELECTION: DiySelection = {
  claspId: "clasp-keyring-silver",
  lanyardId: "lanyard-none",
  charmIds: [],
  boardColorId: DEFAULT_BOARD_COLOR_ID,
};

const ALL_ITEMS: CatalogItem[] = [...CLASP_GROUPS, ...LANYARD_GROUPS, ...CHARM_GROUPS].flatMap((g) => g.items);

export function getItem(id: string): CatalogItem {
  const found = ALL_ITEMS.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown catalog item: ${id}`);
  return found;
}

export function groupsForTab(tab: "clasp" | "lanyard" | "charm"): CatalogGroup[] {
  if (tab === "clasp") return CLASP_GROUPS;
  if (tab === "lanyard") return LANYARD_GROUPS;
  return CHARM_GROUPS;
}

export function computePrice(selection: DiySelection, quantity = 1): PriceBreakdown {
  const clasp = getItem(selection.claspId);
  const lanyard = getItem(selection.lanyardId);
  const charms = selection.charmIds.map(getItem);
  const board = getBoardColor(selection.boardColorId || DEFAULT_BOARD_COLOR_ID);
  const charmSum = charms.reduce((sum, c) => sum + c.price, 0);
  const unit = roundMoney(BASE_CHARM_PRICE + clasp.price + lanyard.price + charmSum);
  const qty = Math.max(1, Math.floor(quantity));
  const lines = [
    { label: "透明 PVC 主挂件（约 5 cm 标准规格）", amount: BASE_CHARM_PRICE },
    { label: `底板颜色：${board.code} ${board.name}`, amount: 0 },
    { label: `${clasp.groupLabel} · ${clasp.code} ${clasp.name}`, amount: clasp.price },
    { label: `${lanyard.groupLabel} · ${lanyard.code} ${lanyard.name}`, amount: lanyard.price },
    ...charms.map((c) => ({ label: `迷你挂件 · ${c.code} ${c.name}`, amount: c.price })),
  ];
  return {
    base: BASE_CHARM_PRICE,
    clasp: clasp.price,
    lanyard: lanyard.price,
    charms: charmSum,
    quantity: qty,
    unit,
    total: roundMoney(unit * qty),
    lines,
  };
}

export function formatYuan(value: number): string {
  return `¥${value.toFixed(1).replace(/\.0$/, "")}`;
}

function item(
  id: string,
  kind: CatalogItem["kind"],
  group: string,
  groupLabel: string,
  code: string,
  name: string,
  price: number,
  swatch: string,
  extra: Partial<CatalogItem> = {},
): CatalogItem {
  return { id, kind, group, groupLabel, code, name, price, swatch, ...extra };
}

function roundMoney(n: number): number {
  return Math.round(n * 10) / 10;
}
