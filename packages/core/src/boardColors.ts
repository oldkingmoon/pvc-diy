export type BoardColor = {
  id: string;
  code: string;
  name: string;
  swatch: string;
  color: number;
  attenuation: number;
  attenuationDistance: number;
  transmission: number;
  iridescence: number;
  edge: number;
  shadow: number;
};

export const BOARD_COLORS: BoardColor[] = [
  board("board-clear", "01", "高透无色", "#F4FBFF", 0xf7fbff, 0xf4fbff, 2.6, 1, 0, 0xffffff, 0xd9dde3),
  board("board-iridescent", "02", "炫彩幻彩", "#E8F4FF", 0xf7fbff, 0xeaf6ff, 2.2, 1, 1, 0xf4e8ff, 0xe7d7f2),
  board("board-neon-yellow", "03", "荧光黄", "#C8E61E", 0xc8e61e, 0xb6d414, 0.85, 0.92, 0, 0xe6ff4a, 0xd5e86a),
  board("board-cerulean", "04", "海蓝色", "#1E78C8", 0x1e78c8, 0x165ea0, 0.9, 0.9, 0, 0x4aa0ea, 0x8eb6d8),
  board("board-amber", "05", "琥珀橙", "#E67612", 0xe67612, 0xc45e0c, 0.88, 0.9, 0, 0xff9a3a, 0xe0b48a),
  board("board-magenta", "06", "玫红色", "#C81E78", 0xc81e78, 0xa01660, 0.88, 0.9, 0, 0xef4aa0, 0xd9a0be),
  board("board-emerald", "07", "祖母绿", "#128A38", 0x128a38, 0x0d6c2b, 0.9, 0.9, 0, 0x2fbf62, 0x9ec9ab),
  board("board-espresso", "08", "黑茶色", "#3A1B0E", 0x3a1b0e, 0x2a1209, 0.7, 0.82, 0, 0x6a3a24, 0xb7a398),
];

export const DEFAULT_BOARD_COLOR_ID = "board-clear";

export function getBoardColor(id: string): BoardColor {
  return BOARD_COLORS.find((c) => c.id === id) ?? BOARD_COLORS[0];
}

function board(
  id: string,
  code: string,
  name: string,
  swatch: string,
  color: number,
  attenuation: number,
  attenuationDistance: number,
  transmission: number,
  iridescence: number,
  edge: number,
  shadow: number,
): BoardColor {
  return { id, code, name, swatch, color, attenuation, attenuationDistance, transmission, iridescence, edge, shadow };
}
