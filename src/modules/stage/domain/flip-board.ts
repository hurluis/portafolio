import { GLYPH_HEIGHT, GLYPH_WIDTH, GLYPHS } from "./pixel-font";

export interface BoardSize {
  readonly columns: number;
  readonly rows: number;
}

/** Un valor por disco, fila por fila: 1 muestra la cara clara. */
export type BoardPattern = Uint8Array;

const LETTER_STEP = GLYPH_WIDTH + 1;
const LINE_STEP = GLYPH_HEIGHT + 1;
const LARGEST_SCALE = 3;

/** Deja solo lo que el tablero sabe escribir: mayúsculas sin tildes, con la Ñ intacta. */
export function toBoardText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/(?<=n)\u0303/gi, "~")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/n~/gi, "Ñ")
    .toUpperCase()
    .replace(/[^A-ZÑ0-9.,!?+\-&@/: ]/g, "");
}

function splitEvenly(word: string, maxLetters: number): readonly string[] {
  if (word.length <= maxLetters) return [word];
  const size = Math.ceil(word.length / Math.ceil(word.length / maxLetters));
  return Array.from({ length: Math.ceil(word.length / size) }, (_, i) =>
    word.slice(i * size, (i + 1) * size),
  );
}

function wrapWords(words: readonly string[], maxLetters: number): readonly string[] {
  const lines: string[] = [];
  for (const word of words) {
    const pieces = splitEvenly(word, maxLetters);
    const last = lines.at(-1);
    const fitsInLast =
      pieces.length === 1 && last !== undefined && last.length + 1 + word.length <= maxLetters;
    if (fitsInLast) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(...pieces);
  }
  return lines;
}

/** La letra más grande que cabe sin partir palabras; si ninguna cabe, la más pequeña. */
function largestFit(words: readonly string[], { columns, rows }: BoardSize) {
  for (let scale = LARGEST_SCALE; scale > 1; scale--) {
    const lines = wrapWords(words, Math.floor((columns + scale) / (LETTER_STEP * scale)));
    const wholeWords = words.every((w) => (w.length * LETTER_STEP - 1) * scale <= columns);
    if (wholeWords && (lines.length * LINE_STEP - 1) * scale <= rows - 2) return { scale, lines };
  }
  const lines = wrapWords(words, Math.floor((columns + 1) / LETTER_STEP));
  return { scale: 1, lines: lines.slice(0, Math.floor((rows + 1) / LINE_STEP)) };
}

/** Escribe un texto centrado, en renglones, con la letra más grande que quepa. */
export function writeOnBoard(text: string, board: BoardSize): BoardPattern {
  const { columns, rows } = board;
  const pattern = new Uint8Array(columns * rows);
  const words = toBoardText(text).split(/\s+/).filter(Boolean);
  if (!words.length) return pattern;

  const { scale, lines } = largestFit(words, board);
  const top = Math.floor((rows - (lines.length * LINE_STEP - 1) * scale) / 2);
  lines.forEach((line, lineIndex) => {
    const left = Math.floor((columns - (line.length * LETTER_STEP - 1) * scale) / 2);
    [...line].forEach((letter, letterIndex) => {
      const glyph = GLYPHS[letter];
      if (!glyph) return;
      for (let y = 0; y < GLYPH_HEIGHT * scale; y++)
        for (let x = 0; x < GLYPH_WIDTH * scale; x++) {
          const bits = glyph[Math.floor(y / scale)] ?? 0;
          if (!((bits >> (GLYPH_WIDTH - 1 - Math.floor(x / scale))) & 1)) continue;
          const column = left + letterIndex * LETTER_STEP * scale + x;
          const row = top + lineIndex * LINE_STEP * scale + y;
          if (column >= 0 && column < columns && row >= 0 && row < rows)
            pattern[row * columns + column] = 1;
        }
    });
  });
  return pattern;
}

/** Pasa un dibujo hecho con `#` al centro del tablero. */
export function drawOnBoard(
  drawing: readonly string[],
  { columns, rows }: BoardSize,
): BoardPattern {
  const pattern = new Uint8Array(columns * rows);
  const left = Math.floor((columns - Math.max(...drawing.map((line) => line.length))) / 2);
  const top = Math.floor((rows - drawing.length) / 2);
  drawing.forEach((line, y) => {
    [...line].forEach((mark, x) => {
      if (mark === "#") pattern[(top + y) * columns + left + x] = 1;
    });
  });
  return pattern;
}
