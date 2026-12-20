export type BoardColor = {
  id: string;
  code: string;
  name: string;
  swatch: string;
  color: number;
  opacity: number;
  roughness: number;
  edge: number;
  frost: number;
  thumbUrl?: string;
};

export const BOARD_COLORS: BoardColor[] = [
  { id: "board-clear", code: "01", name: "高透透明", swatch: "#F7FBFF", color: 0xffffff, opacity: 0.16, roughness: 0.03, edge: 0xe6edf4, frost: 0 },
  { id: "board-frost", code: "02", name: "磨砂半透", swatch: "#E8EEF2", color: 0xf4f7fa, opacity: 0.42, roughness: 0.46, edge: 0xd5dee6, frost: 1 },
  { id: "board-milk", code: "03", name: "奶白透边", swatch: "#F4EFE4", color: 0xf7f1e6, opacity: 0.38, roughness: 0.22, edge: 0xfff8ee, frost: 0.35 },
  { id: "board-pink", code: "04", name: "淡粉透边", swatch: "#F6D5DE", color: 0xf8d7e0, opacity: 0.3, roughness: 0.08, edge: 0xffe8ef, frost: 0.1 },
  { id: "board-blue", code: "05", name: "淡蓝透边", swatch: "#D5E6F6", color: 0xd7e8f8, opacity: 0.3, roughness: 0.08, edge: 0xeaf4ff, frost: 0.1 },
];

export const DEFAULT_BOARD_COLOR_ID = "board-clear";

export function getBoardColor(id: string): BoardColor {
  return BOARD_COLORS.find((c) => c.id === id) ?? BOARD_COLORS[0];
}
