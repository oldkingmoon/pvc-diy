import type { CatalogGroup, CatalogItem, DiySelection, PriceBreakdown } from "./types";

export const BASE_CHARM_PRICE = 29.9;

export const CLASP_GROUPS: CatalogGroup[] = [
  {
    id: "carabiner",
    label: "登山扣",
    kind: "clasp",
    items: [
      item("clasp-carabiner-yellow", "clasp", "carabiner", "登山扣", "01", "黄色", 3, "#F5C542", { metal: "yellow" }),
      item("clasp-carabiner-blue", "clasp", "carabiner", "登山扣", "02", "蓝色", 3, "#3D7CFF", { metal: "blue" }),
      item("clasp-carabiner-coral", "clasp", "carabiner", "登山扣", "03", "珊瑚红", 3, "#FF6B5A", { metal: "coral" }),
    ],
  },
  {
    id: "keyring",
    label: "钥匙圈",
    kind: "clasp",
    items: [
      item("clasp-keyring-silver", "clasp", "keyring", "钥匙圈", "01", "银色圈", 2, "#C9CED6", { metal: "silver" }),
      item("clasp-keyring-gold", "clasp", "keyring", "钥匙圈", "02", "金色圈", 2, "#E0B34A", { metal: "gold" }),
    ],
  },
];

export const LANYARD_GROUPS: CatalogGroup[] = [
  {
    id: "braid",
    label: "编织绳",
    kind: "lanyard",
    items: [
      item("lanyard-braid-blue-orange", "lanyard", "braid", "编织绳", "01", "蓝橙", 5, "#3D7CFF", {
        lanyardStyle: "braid",
        braidPalette: ["#2F6BFF", "#FF8A3D"],
      }),
      item("lanyard-braid-pink-green", "lanyard", "braid", "编织绳", "02", "粉绿", 5, "#FF7EB3", {
        lanyardStyle: "braid",
        braidPalette: ["#FF7EB3", "#3ECF8E"],
      }),
    ],
  },
  {
    id: "chain",
    label: "金属链",
    kind: "lanyard",
    items: [
      item("lanyard-chain-short", "lanyard", "chain", "金属链", "01", "短链", 4, "#C9CED6", {
        lanyardStyle: "chain",
        chainLength: "short",
        metal: "silver",
      }),
      item("lanyard-chain-long", "lanyard", "chain", "金属链", "02", "细长链", 6, "#C9CED6", {
        lanyardStyle: "chain",
        chainLength: "long",
        metal: "silver",
      }),
    ],
  },
  {
    id: "none",
    label: "无",
    kind: "lanyard",
    items: [
      item("lanyard-none", "lanyard", "none", "无", "00", "不配挂绳", 0, "#E8E4DC", { lanyardStyle: "none" }),
    ],
  },
];

export const CHARM_GROUPS: CatalogGroup[] = [
  {
    id: "mini",
    label: "迷你件",
    kind: "charm",
    items: [
      item("charm-clear", "charm", "mini", "迷你件", "00", "清空", 0, "#F4F1EA", { miniKind: "clear" }),
      item("charm-bottle", "charm", "mini", "迷你件", "01", "透明小酒瓶", 8, "#B9E7FF", { miniKind: "bottle" }),
      item("charm-coffee", "charm", "mini", "迷你件", "02", "迷你咖啡杯", 8, "#C9844A", { miniKind: "coffee" }),
      item("charm-tag", "charm", "mini", "迷你件", "03", "彩色布标", 6, "#FF8FB8", { miniKind: "tag" }),
    ],
  },
];

export const DEFAULT_SELECTION: DiySelection = {
  claspId: "clasp-keyring-silver",
  lanyardId: "lanyard-chain-short",
  charmIds: [],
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
  const charmSum = charms.reduce((sum, c) => sum + c.price, 0);
  const unit = roundMoney(BASE_CHARM_PRICE + clasp.price + lanyard.price + charmSum);
  const qty = Math.max(1, Math.floor(quantity));
  const lines = [
    { label: "透明 PVC 主挂件（标准工厂规格）", amount: BASE_CHARM_PRICE },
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
