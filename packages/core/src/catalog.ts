import { DEFAULT_BOARD_COLOR_ID, getBoardColor } from "./boardColors";
import type { CatalogGroup, CatalogItem, DiySelection, PriceBreakdown } from "./types";

export const BASE_CHARM_PRICE = 29.9;

export const CLASP_GROUPS: CatalogGroup[] = [
  {
    id: "pushgate",
    label: "按压扣",
    kind: "clasp",
    items: [
      item("clasp-pushgate-champagne", "clasp", "pushgate", "按压扣", "01", "香槟金按压扣", 6, "#D4B66A", { metal: "gold" }),
      item("clasp-pushgate-silver", "clasp", "pushgate", "按压扣", "02", "亮银按压扣", 6, "#EEF2F6", { metal: "silver" }),
    ],
  },
  {
    id: "keyring",
    label: "钥匙圈",
    kind: "clasp",
    items: [item("clasp-keyring-silver", "clasp", "keyring", "钥匙圈", "01", "银色钥匙圈", 2, "#D5DCE4", { metal: "silver" })],
  },
  {
    id: "lobster",
    label: "龙虾扣",
    kind: "clasp",
    items: [item("clasp-lobster-silver", "clasp", "lobster", "龙虾扣", "01", "银色龙虾扣", 4, "#D5DCE4", { metal: "silver" })],
  },
  {
    id: "carabiner",
    label: "登山扣",
    kind: "clasp",
    items: [
      item("clasp-carabiner-blue", "clasp", "carabiner", "登山扣", "01", "钴蓝", 3, "#2F6BFF", { metal: "blue" }),
      item("clasp-carabiner-pink", "clasp", "carabiner", "登山扣", "02", "樱粉", 3, "#FF8FB8", { metal: "pink" }),
      item("clasp-carabiner-mint", "clasp", "carabiner", "登山扣", "03", "薄荷绿", 3, "#7ED9B8", { metal: "mint" }),
      item("clasp-carabiner-yellow", "clasp", "carabiner", "登山扣", "04", "明黄", 3, "#F2C94C", { metal: "yellow" }),
      item("clasp-carabiner-black", "clasp", "carabiner", "登山扣", "05", "哑光黑", 3, "#2A2D33", { metal: "black" }),
    ],
  },
];

export const LANYARD_GROUPS: CatalogGroup[] = [
  {
    id: "none",
    label: "直挂",
    kind: "lanyard",
    items: [item("lanyard-none", "lanyard", "none", "直挂", "00", "无（直挂小环）", 0, "#E8E4DC", { lanyardStyle: "none" })],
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
      item("lanyard-ball-silver", "lanyard", "ball", "金属链", "03", "银色波珠链", 4, "#D5DCE4", {
        lanyardStyle: "ball",
        metal: "silver",
      }),
    ],
  },
  {
    id: "braid",
    label: "编织绳",
    kind: "lanyard",
    items: [
      item("lanyard-braid-blue-white", "lanyard", "braid", "编织绳", "01", "蓝白编织挂绳", 6, "#2F6BFF", {
        lanyardStyle: "braid",
        braidPalette: ["#1F5BFF", "#F4F7FF"],
        tagColor: "#F4F1EA",
      }),
      item("lanyard-braid-green-yellow", "lanyard", "braid", "编织绳", "02", "绿黄编织挂绳", 6, "#2FBF71", {
        lanyardStyle: "braid",
        braidPalette: ["#1FAF68", "#F2D24A"],
        tagColor: "#F7F4EE",
      }),
      item("lanyard-braid-black-gray", "lanyard", "braid", "编织绳", "03", "黑灰编织挂绳", 6, "#3A3D44", {
        lanyardStyle: "braid",
        braidPalette: ["#2A2D33", "#C5C8CE"],
        tagColor: "#F4F1EA",
      }),
      item("lanyard-braid-pink-white", "lanyard", "braid", "编织绳", "04", "粉白编织挂绳", 6, "#FF8FB8", {
        lanyardStyle: "braid",
        braidPalette: ["#FF7EB3", "#FFF6FA"],
        tagColor: "#FFF4F8",
      }),
    ],
  },
];

export const CHARM_GROUPS: CatalogGroup[] = [
  {
    id: "mini",
    label: "小挂件",
    kind: "charm",
    items: [
      item("charm-clear", "charm", "mini", "小挂件", "00", "清空", 0, "#F4F1EA", { miniKind: "clear" }),
      item("charm-bottle", "charm", "mini", "小挂件", "01", "透明小酒瓶", 8, "#B9E7FF", { miniKind: "bottle", sizeCm: 2.4 }),
      item("charm-coffee", "charm", "mini", "小挂件", "02", "迷你咖啡杯", 8, "#C9844A", { miniKind: "coffee", sizeCm: 2.2 }),
      item("charm-flower", "charm", "mini", "小挂件", "03", "透明小花+铃铛", 8, "#B9F0C8", { miniKind: "flower", sizeCm: 2.3 }),
      item("charm-sushi", "charm", "mini", "小挂件", "04", "三文鱼寿司", 9, "#FF8A3D", { miniKind: "sushi", sizeCm: 2.4 }),
    ],
  },
];

export const DEFAULT_SELECTION: DiySelection = {
  claspId: "clasp-pushgate-champagne",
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
  return {
    base: BASE_CHARM_PRICE,
    clasp: clasp.price,
    lanyard: lanyard.price,
    charms: charmSum,
    quantity: qty,
    unit,
    total: roundMoney(unit * qty),
    lines: [
      { label: "透明 PVC 主挂件", amount: BASE_CHARM_PRICE },
      { label: `底板：${board.code} ${board.name}`, amount: 0 },
      { label: `${clasp.groupLabel} · ${clasp.name}`, amount: clasp.price },
      { label: `${lanyard.groupLabel} · ${lanyard.name}`, amount: lanyard.price },
      ...charms.map((c) => ({ label: `小挂件 · ${c.name}`, amount: c.price })),
    ],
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
