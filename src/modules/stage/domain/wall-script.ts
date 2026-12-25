import {
  drawOnBoard,
  toBoardText,
  writeOnBoard,
  type BoardPattern,
  type BoardSize,
} from "./flip-board";

const CHECK_MARK = [
  "...............##",
  "..............###",
  ".............###.",
  "............###..",
  "...........###...",
  "..........###....",
  "##.......###.....",
  "###.....###......",
  ".###...###.......",
  "..###.###........",
  "...#####.........",
  "....###..........",
  ".....#...........",
];

const CART = [
  "###...............",
  "####..............",
  "..##..............",
  "..################",
  "...##............#",
  "...###############",
  "...##...#...#...##",
  "....#############.",
  "....##...........",
  "....#############.",
  "..................",
  ".....##......##...",
  "....####....####..",
  ".....##......##...",
];

const LONGEST_TEXT = 24;

export interface WallScript {
  readonly closing: boolean;
  readonly greetings: readonly string[];
  readonly thanks: string;
  /** Lo que se pidió escribir ya mismo, por ejemplo al señalar un botón. */
  readonly pinned: string;
  /** Quien dejó su nombre en el formulario. */
  readonly visitor: string;
}

const shorten = (text: string): string => toBoardText(text).trim().slice(0, LONGEST_TEXT);

/** Qué muestra el muro en cada turno. */
export function wallPattern(script: WallScript, turn: number, board: BoardSize): BoardPattern {
  const write = (text: string) => writeOnBoard(shorten(text), board);
  if (script.closing) {
    const lines = shorten(script.visitor) ? [script.visitor, script.thanks] : [script.thanks];
    return write(lines[turn % lines.length] ?? "");
  }
  if (shorten(script.pinned)) return write(script.pinned);

  const [hello = "", name = "", figure = ""] = script.greetings;
  const cycle = [
    () => write(hello),
    () => write(name),
    () => drawOnBoard(CHECK_MARK, board),
    () => write(figure),
    () => drawOnBoard(CART, board),
  ];
  return cycle[turn % cycle.length]?.() ?? write(hello);
}

/** De cerca ya no se lee: una ola recorre el tablero para que se vea girar el mecanismo. */
export function wavePattern(turn: number, { columns, rows }: BoardSize): BoardPattern {
  const wave = new Uint8Array(columns * rows);
  for (let i = 0; i < wave.length; i++) {
    const x = (i % columns) - columns / 2;
    const y = rows / 2 - Math.floor(i / columns);
    const height = Math.sin(x * 0.42 + y * 0.3 - turn * 1.5) + Math.sin(y * 0.5 + turn) * 0.6;
    wave[i] = height > 0.1 ? 1 : 0;
  }
  return wave;
}
